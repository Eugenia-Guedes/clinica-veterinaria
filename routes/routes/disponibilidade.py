
import unicodedata
from datetime import date, datetime

from flask import Blueprint, jsonify, request
from sqlalchemy.exc import SQLAlchemyError

from extensions import db
from models.consulta import Consulta
from models.disponibilidade import Disponibilidade
from models.veterinario import Veterinario
from services.autorizacao import admin_required


disponibilidade_bp = Blueprint("disponibilidade", __name__)

DIAS_SEMANA = (
    "segunda",
    "terca",
    "quarta",
    "quinta",
    "sexta",
    "sabado",
    "domingo",
)

DIA_DOMINGO = "domingo"


def disponibilidade_para_dict(disponibilidade):
    """Converte uma disponibilidade em dicionário para resposta JSON."""
    return {
        "id": disponibilidade.id,
        "veterinario_id": disponibilidade.veterinario_id,
        "dia_semana": disponibilidade.dia_semana,
        "hora_inicio": disponibilidade.hora_inicio,
        "hora_fim": disponibilidade.hora_fim,
    }


def inteiro_valido(valor):
    """Aceita inteiros, mas rejeita valores booleanos."""
    return isinstance(valor, int) and not isinstance(valor, bool)


def normalizar_dia(valor):
    """Normaliza o nome do dia, removendo acentos e espaços."""
    if not isinstance(valor, str):
        return None

    texto = unicodedata.normalize("NFD", valor.strip().lower())
    texto = "".join(
        caractere
        for caractere in texto
        if unicodedata.category(caractere) != "Mn"
    )

    return texto if texto in DIAS_SEMANA else None


def normalizar_hora(valor):
    """Valida e normaliza um horário para o formato HH:MM."""
    try:
        return datetime.strptime(valor, "%H:%M").strftime("%H:%M")
    except (ValueError, TypeError):
        return None


def validar_horarios(hora_inicio, hora_fim):
    """Verifica se os horários são válidos e se o início precede o fim."""
    inicio = normalizar_hora(hora_inicio)
    fim = normalizar_hora(hora_fim)

    return inicio is not None and fim is not None and inicio < fim


def veterinario_existe(veterinario_id):
    """Verifica se o veterinário está cadastrado."""
    return db.session.get(Veterinario, veterinario_id) is not None


def existe_sobreposicao(
    veterinario_id,
    dia_semana,
    hora_inicio,
    hora_fim,
    ignorar_id=None,
):
    """
    Verifica se existe outro período que se sobrepõe ao informado.

    Períodos consecutivos são permitidos:
    08:00–12:00 e 12:00–16:00.
    """
    consulta = Disponibilidade.query.filter(
        Disponibilidade.veterinario_id == veterinario_id,
        Disponibilidade.dia_semana == dia_semana,
        Disponibilidade.hora_inicio < hora_fim,
        Disponibilidade.hora_fim > hora_inicio,
    )

    if ignorar_id is not None:
        consulta = consulta.filter(Disponibilidade.id != ignorar_id)

    return consulta.first() is not None


def validar_dados_disponibilidade(
    veterinario_id,
    dia_semana,
    hora_inicio,
    hora_fim,
    ignorar_id=None,
):
    """
    Valida os dados de uma disponibilidade.

    Retorna uma mensagem de erro ou None quando os dados são válidos.
    """
    if not inteiro_valido(veterinario_id):
        return "veterinario_id deve ser um número inteiro", 400

    dia_normalizado = normalizar_dia(dia_semana)

    if dia_normalizado is None:
        return "Dia da semana inválido", 400

    if dia_normalizado == DIA_DOMINGO:
        return "Não é permitido cadastrar disponibilidade aos domingos", 400

    inicio = normalizar_hora(hora_inicio)
    fim = normalizar_hora(hora_fim)

    if inicio is None or fim is None or inicio >= fim:
        return "Horários inválidos. Use HH:MM e informe o início antes do fim", 400

    if not veterinario_existe(veterinario_id):
        return "Veterinário não encontrado", 404

    if existe_sobreposicao(
        veterinario_id,
        dia_normalizado,
        inicio,
        fim,
        ignorar_id,
    ):
        return "O horário informado se sobrepõe a outra disponibilidade", 409

    return None, None


def salvar_alteracao():
    """Confirma a transação ou desfaz alterações em caso de falha."""
    try:
        db.session.commit()
        return True
    except SQLAlchemyError:
        db.session.rollback()
        return False


def existe_consulta_futura_sem_cobertura(
    veterinario_id,
    dia_semana,
    disponibilidade_id,
    nova_disponibilidade=None,
):
    """Verifica se a alteração deixa consultas futuras sem horário disponível."""
    consultas = Consulta.query.filter(
        Consulta.veterinario_id == veterinario_id,
        Consulta.data >= date.today(),
        Consulta.status.in_(("Agendada", "Remarcada")),
    ).all()

    periodos = Disponibilidade.query.filter_by(
        veterinario_id=veterinario_id,
        dia_semana=dia_semana,
    ).filter(
        Disponibilidade.id != disponibilidade_id
    ).all()

    horarios = [
        (
            datetime.strptime(periodo.hora_inicio, "%H:%M").hour * 60
            + datetime.strptime(periodo.hora_inicio, "%H:%M").minute,
            datetime.strptime(periodo.hora_fim, "%H:%M").hour * 60
            + datetime.strptime(periodo.hora_fim, "%H:%M").minute,
        )
        for periodo in periodos
    ]

    if nova_disponibilidade is not None:
        novo_veterinario_id, novo_dia, nova_inicio, nova_fim = nova_disponibilidade

        if (
            novo_veterinario_id == veterinario_id
            and novo_dia == dia_semana
        ):
            inicio = datetime.strptime(nova_inicio, "%H:%M")
            fim = datetime.strptime(nova_fim, "%H:%M")
            horarios.append((
                inicio.hour * 60 + inicio.minute,
                fim.hour * 60 + fim.minute,
            ))

    for consulta in consultas:
        if DIAS_SEMANA[consulta.data.weekday()] != dia_semana:
            continue

        if isinstance(consulta.hora, str):
            horario = datetime.strptime(consulta.hora, "%H:%M")
        else:
            horario = consulta.hora

        inicio_consulta = horario.hour * 60 + horario.minute
        fim_consulta = inicio_consulta + consulta.duracao_minutos

        if not any(
            inicio_consulta >= inicio_periodo
            and fim_consulta <= fim_periodo
            for inicio_periodo, fim_periodo in horarios
        ):
            return True

    return False


@disponibilidade_bp.route("/disponibilidade", methods=["POST"])
@admin_required()
def cadastrar_disponibilidade():
    dados = request.get_json(silent=True)

    if not isinstance(dados, dict):
        return jsonify({"erro": "Envie um objeto JSON válido"}), 400

    campos_obrigatorios = (
        "veterinario_id",
        "dia_semana",
        "hora_inicio",
        "hora_fim",
    )

    if any(campo not in dados for campo in campos_obrigatorios):
        return jsonify({
            "erro": "veterinario_id, dia_semana, hora_inicio e hora_fim são obrigatórios"
        }), 400

    erro, status = validar_dados_disponibilidade(
        dados["veterinario_id"],
        dados["dia_semana"],
        dados["hora_inicio"],
        dados["hora_fim"],
    )

    if erro:
        return jsonify({"erro": erro}), status

    nova_disponibilidade = Disponibilidade(
        veterinario_id=dados["veterinario_id"],
        dia_semana=normalizar_dia(dados["dia_semana"]),
        hora_inicio=normalizar_hora(dados["hora_inicio"]),
        hora_fim=normalizar_hora(dados["hora_fim"]),
    )

    db.session.add(nova_disponibilidade)

    if not salvar_alteracao():
        return jsonify({"erro": "Não foi possível cadastrar a disponibilidade"}), 500

    return jsonify({
        "mensagem": "Disponibilidade cadastrada com sucesso",
        "disponibilidade": disponibilidade_para_dict(nova_disponibilidade),
    }), 201


@disponibilidade_bp.route("/disponibilidade", methods=["GET"])
def listar_disponibilidades():
    veterinario_id = request.args.get("veterinario_id", type=int)

    consulta = Disponibilidade.query

    if veterinario_id is not None:
        consulta = consulta.filter_by(veterinario_id=veterinario_id)

    disponibilidades = consulta.order_by(
        Disponibilidade.veterinario_id,
        Disponibilidade.dia_semana,
        Disponibilidade.hora_inicio,
    ).all()

    return jsonify([
        disponibilidade_para_dict(item)
        for item in disponibilidades
    ]), 200


@disponibilidade_bp.route("/disponibilidade/<int:id>", methods=["GET"])
def buscar_disponibilidade(id):
    disponibilidade = db.session.get(Disponibilidade, id)

    if disponibilidade is None:
        return jsonify({"erro": "Disponibilidade não encontrada"}), 404

    return jsonify(disponibilidade_para_dict(disponibilidade)), 200


@disponibilidade_bp.route("/disponibilidade/<int:id>", methods=["PUT"])
@admin_required()
def atualizar_disponibilidade(id):
    disponibilidade = db.session.get(Disponibilidade, id)

    if disponibilidade is None:
        return jsonify({"erro": "Disponibilidade não encontrada"}), 404

    dados = request.get_json(silent=True)

    if not isinstance(dados, dict) or not dados:
        return jsonify({"erro": "Envie um objeto JSON válido com os dados da atualização"}), 400

    veterinario_id = dados.get(
        "veterinario_id",
        disponibilidade.veterinario_id,
    )
    dia_semana = dados.get(
        "dia_semana",
        disponibilidade.dia_semana,
    )
    hora_inicio = dados.get(
        "hora_inicio",
        disponibilidade.hora_inicio,
    )
    hora_fim = dados.get(
        "hora_fim",
        disponibilidade.hora_fim,
    )

    erro, status = validar_dados_disponibilidade(
        veterinario_id,
        dia_semana,
        hora_inicio,
        hora_fim,
        ignorar_id=id,
    )

    if erro:
        return jsonify({"erro": erro}), status

    dia_normalizado = normalizar_dia(dia_semana)
    inicio_normalizado = normalizar_hora(hora_inicio)
    fim_normalizado = normalizar_hora(hora_fim)

    if existe_consulta_futura_sem_cobertura(
        disponibilidade.veterinario_id,
        disponibilidade.dia_semana,
        id,
        (
            veterinario_id,
            dia_normalizado,
            inicio_normalizado,
            fim_normalizado,
        ),
    ):
        return jsonify({
            "erro": (
                "A alteração deixaria consultas futuras fora "
                "da disponibilidade do veterinário"
            )
        }), 409

    disponibilidade.veterinario_id = veterinario_id
    disponibilidade.dia_semana = dia_normalizado
    disponibilidade.hora_inicio = normalizar_hora(hora_inicio)
    disponibilidade.hora_fim = normalizar_hora(hora_fim)

    if not salvar_alteracao():
        return jsonify({"erro": "Não foi possível atualizar a disponibilidade"}), 500

    return jsonify({
        "mensagem": "Disponibilidade atualizada com sucesso",
        "disponibilidade": disponibilidade_para_dict(disponibilidade),
    }), 200


@disponibilidade_bp.route("/disponibilidade/<int:id>", methods=["DELETE"])
@admin_required()
def excluir_disponibilidade(id):
    disponibilidade = db.session.get(Disponibilidade, id)

    if disponibilidade is None:
        return jsonify({"erro": "Disponibilidade não encontrada"}), 404

    if existe_consulta_futura_sem_cobertura(
        disponibilidade.veterinario_id,
        disponibilidade.dia_semana,
        id,
    ):
        return jsonify({
            "erro": (
                "A exclusão deixaria consultas futuras fora "
                "da disponibilidade do veterinário"
            )
        }), 409

    db.session.delete(disponibilidade)

    if not salvar_alteracao():
        return jsonify({"erro": "Não foi possível excluir a disponibilidade"}), 500

    return jsonify({
        "mensagem": "Disponibilidade excluída com sucesso"
    }), 200


@disponibilidade_bp.route("/disponibilidade/verificar", methods=["GET"])
def verificar_disponibilidade():
    veterinario_id = request.args.get("veterinario_id", type=int)
    data = request.args.get("data")
    hora = request.args.get("hora")
    duracao_param = request.args.get("duracao_minutos")

    if veterinario_id is None or not data or not hora:
        return jsonify({
            "erro": "veterinario_id, data e hora são obrigatórios"
        }), 400

    if veterinario_id <= 0:
        return jsonify({"erro": "veterinario_id deve ser positivo"}), 400

    try:
        data_consulta = datetime.strptime(data, "%Y-%m-%d")
        hora_consulta = datetime.strptime(hora, "%H:%M")

        duracao = 30 if duracao_param is None else int(duracao_param)
    except (ValueError, TypeError):
        return jsonify({
            "erro": "Data, hora ou duração inválida"
        }), 400

    if duracao not in (30, 45, 60):
        return jsonify({
            "erro": "A duração deve ser 30, 45 ou 60 minutos"
        }), 400

    if data_consulta.weekday() == 6:
        return jsonify({
            "disponivel": False,
            "mensagem": "Não há atendimento aos domingos",
        }), 200

    if not veterinario_existe(veterinario_id):
        return jsonify({"erro": "Veterinário não encontrado"}), 404

    dia_semana = DIAS_SEMANA[data_consulta.weekday()]
    inicio_consulta = hora_consulta.hour * 60 + hora_consulta.minute
    fim_consulta = inicio_consulta + duracao

    disponibilidades = Disponibilidade.query.filter_by(
        veterinario_id=veterinario_id,
        dia_semana=dia_semana,
    ).all()

    horario_dentro_expediente = any(
        inicio_consulta >= (
            datetime.strptime(item.hora_inicio, "%H:%M").hour * 60
            + datetime.strptime(item.hora_inicio, "%H:%M").minute
        )
        and fim_consulta <= (
            datetime.strptime(item.hora_fim, "%H:%M").hour * 60
            + datetime.strptime(item.hora_fim, "%H:%M").minute
        )
        for item in disponibilidades
    )

    if not horario_dentro_expediente:
        return jsonify({
            "disponivel": False,
            "mensagem": "A consulta não cabe integralmente na disponibilidade",
        }), 200

    consultas_ativas = Consulta.query.filter(
        Consulta.veterinario_id == veterinario_id,
        Consulta.data == data_consulta.date(),
        Consulta.status != "Cancelada",
    ).all()

    for consulta in consultas_ativas:
        horario_existente = datetime.strptime(consulta.hora, "%H:%M")
        inicio_existente = (
            horario_existente.hour * 60 + horario_existente.minute
        )
        fim_existente = inicio_existente + consulta.duracao_minutos

        if inicio_consulta < fim_existente and inicio_existente < fim_consulta:
            return jsonify({
                "disponivel": False,
                "mensagem": "O horário já está ocupado",
            }), 200

    return jsonify({
        "disponivel": True,
        "mensagem": "Horário disponível",
    }), 200
