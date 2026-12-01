import unicodedata
from datetime import date, datetime

from flask import Blueprint, current_app, jsonify, request
from sqlalchemy import case
from sqlalchemy.exc import SQLAlchemyError

from extensions import db
from models.consulta import Consulta
from models.disponibilidade import Disponibilidade
from models.veterinario import Veterinario
from routes.consultas import (
    DURACAO_PADRAO,
    existe_conflito_veterinario,
    hora_para_minutos,
    validar_duracao,
    veterinario_disponivel,
)

disponibilidade_bp = Blueprint("disponibilidade", __name__)

# Mesma ordem de date.weekday(): segunda = 0 ... domingo = 6.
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

# Consultas que ainda vão acontecer e dependem da disponibilidade.
STATUS_CONSULTA_ATIVA = ("Agendada", "Remarcada")

# Ordena pelos dias da semana, e não em ordem alfabética.
ORDEM_DIA_SEMANA = case(
    {dia: posicao for posicao, dia in enumerate(DIAS_SEMANA)},
    value=Disponibilidade.dia_semana,
    else_=len(DIAS_SEMANA),
)

MSG_CONSULTAS_NA_EXCLUSAO = (
    "Não é possível excluir esta disponibilidade porque existem "
    "consultas agendadas neste período."
)
MSG_CONSULTAS_NA_ALTERACAO = (
    "Não é possível alterar esta disponibilidade porque existem "
    "consultas agendadas que ficariam fora do período de atendimento."
)


# ==========================================================
# CONVERSÕES E VALIDAÇÕES
# ==========================================================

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

    Retorna (mensagem de erro, status HTTP) ou (None, None)
    quando os dados são válidos.
    """
    if not inteiro_valido(veterinario_id):
        return "Selecione um veterinário válido.", 400

    dia_normalizado = normalizar_dia(dia_semana)

    if dia_normalizado is None:
        return "Dia da semana inválido.", 400

    if dia_normalizado == DIA_DOMINGO:
        return "Não é permitido cadastrar disponibilidade aos domingos.", 400

    inicio = normalizar_hora(hora_inicio)
    fim = normalizar_hora(hora_fim)

    if inicio is None or fim is None or inicio >= fim:
        return (
            "Horários inválidos. Use o formato HH:MM e informe "
            "um início anterior ao término."
        ), 400

    if not veterinario_existe(veterinario_id):
        return "Veterinário não encontrado.", 404

    if existe_sobreposicao(
        veterinario_id,
        dia_normalizado,
        inicio,
        fim,
        ignorar_id,
    ):
        return (
            "O horário informado se sobrepõe a outra disponibilidade "
            "do veterinário."
        ), 409

    return None, None


# ==========================================================
# PROTEÇÃO DAS CONSULTAS AGENDADAS
# ==========================================================

def consulta_cabe(consulta, periodos):
    """Verifica se a consulta cabe inteira em algum dos períodos (início, fim)."""
    inicio = hora_para_minutos(consulta.hora)
    fim = inicio + consulta.duracao_minutos

    return any(
        hora_para_minutos(periodo_inicio) <= inicio
        and fim <= hora_para_minutos(periodo_fim)
        for periodo_inicio, periodo_fim in periodos
    )


def existem_consultas_descobertas(disponibilidade, novo_periodo=None):
    """
    Verifica se a exclusão ou alteração de uma disponibilidade deixaria
    alguma consulta futura fora do período de atendimento.

    - Exclusão: novo_periodo = None.
    - Alteração: novo_periodo = (veterinario_id, dia_semana, inicio, fim),
      já validados e normalizados.

    Só são avaliadas as consultas ativas (agendadas ou remarcadas), a partir
    de hoje, que hoje dependem deste período. Consultas antigas fazem parte
    do histórico e não impedem a operação.
    """
    periodo_atual = [(disponibilidade.hora_inicio, disponibilidade.hora_fim)]

    # Demais períodos do mesmo veterinário no mesmo dia, que continuam valendo.
    periodos_restantes = [
        (outro.hora_inicio, outro.hora_fim)
        for outro in Disponibilidade.query.filter(
            Disponibilidade.veterinario_id == disponibilidade.veterinario_id,
            Disponibilidade.dia_semana == disponibilidade.dia_semana,
            Disponibilidade.id != disponibilidade.id,
        ).all()
    ]

    # Na alteração, o novo horário só cobre as consultas se continuar
    # sendo do mesmo veterinário e do mesmo dia.
    if novo_periodo is not None:
        veterinario_id, dia_semana, inicio, fim = novo_periodo

        if (
            veterinario_id == disponibilidade.veterinario_id
            and dia_semana == disponibilidade.dia_semana
        ):
            periodos_restantes.append((inicio, fim))

    consultas = Consulta.query.filter(
        Consulta.veterinario_id == disponibilidade.veterinario_id,
        Consulta.status.in_(STATUS_CONSULTA_ATIVA),
        Consulta.data >= date.today(),
    ).all()

    for consulta in consultas:
        if DIAS_SEMANA[consulta.data.weekday()] != disponibilidade.dia_semana:
            continue

        # A consulta não dependia deste período.
        if not consulta_cabe(consulta, periodo_atual):
            continue

        if not consulta_cabe(consulta, periodos_restantes):
            return True

    return False


# ==========================================================
# ERROS DE BANCO
# ==========================================================

def erro_banco(mensagem):
    """Desfaz a transação, registra o erro e devolve 500 em JSON."""
    db.session.rollback()
    current_app.logger.exception("Erro de banco no módulo de disponibilidade.")
    return jsonify({"erro": mensagem}), 500


# ==========================================================
# CREATE - CADASTRAR DISPONIBILIDADE
# ==========================================================

@disponibilidade_bp.route("/disponibilidade", methods=["POST"])
def cadastrar_disponibilidade():
    dados = request.get_json(silent=True)

    if not isinstance(dados, dict):
        return jsonify({"erro": "Envie os dados em formato JSON."}), 400

    campos_obrigatorios = (
        "veterinario_id",
        "dia_semana",
        "hora_inicio",
        "hora_fim",
    )

    if any(campo not in dados for campo in campos_obrigatorios):
        return jsonify({
            "erro": (
                "Informe o veterinário, o dia da semana, "
                "a hora de início e a hora de término."
            )
        }), 400

    try:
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
        db.session.commit()

    except SQLAlchemyError:
        return erro_banco("Não foi possível cadastrar a disponibilidade.")

    return jsonify({
        "mensagem": "Disponibilidade cadastrada com sucesso.",
        "disponibilidade": disponibilidade_para_dict(nova_disponibilidade),
    }), 201


# ==========================================================
# READ - LISTAR DISPONIBILIDADES
# ==========================================================

@disponibilidade_bp.route("/disponibilidade", methods=["GET"])
def listar_disponibilidades():
    veterinario_id = request.args.get("veterinario_id", type=int)

    try:
        consulta = Disponibilidade.query

        if veterinario_id is not None:
            consulta = consulta.filter_by(veterinario_id=veterinario_id)

        disponibilidades = consulta.order_by(
            Disponibilidade.veterinario_id,
            ORDEM_DIA_SEMANA,
            Disponibilidade.hora_inicio,
        ).all()

    except SQLAlchemyError:
        return erro_banco("Não foi possível listar as disponibilidades.")

    return jsonify([
        disponibilidade_para_dict(item)
        for item in disponibilidades
    ]), 200


# ==========================================================
# READ BY ID - BUSCAR DISPONIBILIDADE
# ==========================================================

@disponibilidade_bp.route("/disponibilidade/<int:id>", methods=["GET"])
def buscar_disponibilidade(id):
    try:
        disponibilidade = db.session.get(Disponibilidade, id)
    except SQLAlchemyError:
        return erro_banco("Não foi possível buscar a disponibilidade.")

    if disponibilidade is None:
        return jsonify({"erro": "Disponibilidade não encontrada."}), 404

    return jsonify(disponibilidade_para_dict(disponibilidade)), 200


# ==========================================================
# UPDATE - ATUALIZAR DISPONIBILIDADE
# ==========================================================

@disponibilidade_bp.route("/disponibilidade/<int:id>", methods=["PUT"])
def atualizar_disponibilidade(id):
    dados = request.get_json(silent=True)

    try:
        disponibilidade = db.session.get(Disponibilidade, id)

        if disponibilidade is None:
            return jsonify({"erro": "Disponibilidade não encontrada."}), 404

        if not isinstance(dados, dict) or not dados:
            return jsonify({
                "erro": "Envie os dados da atualização em formato JSON."
            }), 400

        # Campos não enviados mantêm o valor atual.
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

        novo_periodo = (
            veterinario_id,
            normalizar_dia(dia_semana),
            normalizar_hora(hora_inicio),
            normalizar_hora(hora_fim),
        )

        if existem_consultas_descobertas(disponibilidade, novo_periodo):
            return jsonify({"erro": MSG_CONSULTAS_NA_ALTERACAO}), 409

        (
            disponibilidade.veterinario_id,
            disponibilidade.dia_semana,
            disponibilidade.hora_inicio,
            disponibilidade.hora_fim,
        ) = novo_periodo

        db.session.commit()

    except SQLAlchemyError:
        return erro_banco("Não foi possível atualizar a disponibilidade.")

    return jsonify({
        "mensagem": "Disponibilidade atualizada com sucesso.",
        "disponibilidade": disponibilidade_para_dict(disponibilidade),
    }), 200


# ==========================================================
# DELETE - EXCLUIR DISPONIBILIDADE
# ==========================================================

@disponibilidade_bp.route("/disponibilidade/<int:id>", methods=["DELETE"])
def excluir_disponibilidade(id):
    try:
        disponibilidade = db.session.get(Disponibilidade, id)

        if disponibilidade is None:
            return jsonify({"erro": "Disponibilidade não encontrada."}), 404

        if existem_consultas_descobertas(disponibilidade):
            return jsonify({"erro": MSG_CONSULTAS_NA_EXCLUSAO}), 409

        db.session.delete(disponibilidade)
        db.session.commit()

    except SQLAlchemyError:
        return erro_banco("Não foi possível excluir a disponibilidade.")

    return jsonify({
        "mensagem": "Disponibilidade excluída com sucesso."
    }), 200


# ==========================================================
# VERIFICAR HORÁRIO PARA CONSULTA
# ==========================================================

@disponibilidade_bp.route("/disponibilidade/verificar", methods=["GET"])
def verificar_disponibilidade():
    veterinario_id = request.args.get("veterinario_id", type=int)
    data = request.args.get("data")
    hora = request.args.get("hora")

    if veterinario_id is None or not data or not hora:
        return jsonify({
            "erro": "Informe o veterinário, a data e a hora."
        }), 400

    if veterinario_id <= 0:
        return jsonify({"erro": "Selecione um veterinário válido."}), 400

    try:
        data_consulta = datetime.strptime(data, "%Y-%m-%d")
        hora_consulta = datetime.strptime(hora, "%H:%M")
    except (ValueError, TypeError):
        return jsonify({
            "erro": (
                "Use a data no formato AAAA-MM-DD "
                "e a hora no formato HH:MM."
            )
        }), 400

    # Duração padrão de 30 minutos.
    duracao_texto = request.args.get("duracao_minutos")

    if duracao_texto is None:
        duracao = DURACAO_PADRAO
    else:
        try:
            duracao = int(duracao_texto)
        except ValueError:
            return jsonify({
                "erro": "Duração inválida. Use 30, 45 ou 60 minutos."
            }), 400

    if not validar_duracao(duracao):
        return jsonify({
            "erro": "Duração inválida. Use 30, 45 ou 60 minutos."
        }), 400

    data_obj = data_consulta.date()
    hora_str = hora_consulta.strftime("%H:%M")

    try:
        # Conforme a documentação, veterinário inexistente retorna 404.
        if not veterinario_existe(veterinario_id):
            return jsonify({"erro": "Veterinário não encontrado."}), 404

        # Verifica se toda a consulta cabe no expediente.
        if not veterinario_disponivel(
            veterinario_id,
            data_obj,
            hora_str,
            duracao,
        ):
            return jsonify({
                "disponivel": False,
                "mensagem": "Consulta fora do período de atendimento do veterinário.",
            }), 200

        # Verifica conflito com consultas existentes.
        if existe_conflito_veterinario(
            veterinario_id,
            data_obj,
            hora_str,
            duracao,
        ):
            return jsonify({
                "disponivel": False,
                "mensagem": "O veterinário já possui consulta neste horário.",
            }), 200

    except SQLAlchemyError:
        return erro_banco("Não foi possível verificar a disponibilidade.")

    return jsonify({
        "disponivel": True,
        "mensagem": "Horário disponível.",
    }), 200
