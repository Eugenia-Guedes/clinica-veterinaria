from datetime import date, datetime

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from extensions import db
from models.consulta import Consulta
from models.disponibilidade import Disponibilidade
from models.pet import Pet
from models.veterinario import Veterinario


consultas_bp = Blueprint("consultas", __name__)


def usuario_atual_id():
    """Retorna o ID do usuário autenticado pelo JWT."""
    return int(get_jwt_identity())


def consulta_do_usuario(consulta_id, usuario_id):
    """Busca uma consulta pertencente ao usuário autenticado."""
    return (
        Consulta.query
        .join(Pet, Consulta.pet_id == Pet.id)
        .filter(
            Consulta.id == consulta_id,
            Pet.usuario_id == usuario_id
        )
        .first()
    )

DURACOES_PERMITIDAS = (30, 45, 60)

STATUS_PERMITIDOS = (
    "Agendada",
    "Remarcada",
    "Cancelada",
    "Realizada",
)


def inteiro_valido(valor):
    """Verifica se o valor é inteiro, excluindo booleanos."""
    return isinstance(valor, int) and not isinstance(valor, bool)


def converter_data(texto):
    """Converte uma data no formato AAAA-MM-DD."""
    if not isinstance(texto, str) or not texto.strip():
        return None

    try:
        return date.fromisoformat(texto.strip())
    except (ValueError, TypeError):
        return None


def normalizar_hora(valor):
    """Valida e normaliza horários para o formato HH:MM."""
    if not isinstance(valor, str) or not valor.strip():
        return None

    try:
        return datetime.strptime(
            valor.strip(), "%H:%M"
        ).strftime("%H:%M")
    except (ValueError, TypeError):
        return None


def normalizar_status(valor):
    """Normaliza e valida o status da consulta."""
    if not isinstance(valor, str) or not valor.strip():
        return None

    for status in STATUS_PERMITIDOS:
        if status.lower() == valor.strip().lower():
            return status

    return None


def domingo_nao_permitido(data_consulta):
    """Retorna True quando a data corresponde a um domingo."""
    return data_consulta.weekday() == 6


def hora_em_minutos(hora):
    """Converte HH:MM para minutos desde meia-noite."""
    horario = datetime.strptime(hora, "%H:%M")
    return horario.hour * 60 + horario.minute


def intervalo_consulta(hora, duracao):
    """Retorna início e fim da consulta em minutos."""
    inicio = hora_em_minutos(hora)
    return inicio, inicio + duracao


def veterinario_disponivel(veterinario_id, data_obj, hora, duracao):
    """Verifica se toda a consulta cabe em um período de disponibilidade."""
    if domingo_nao_permitido(data_obj):
        return False

    dias = (
        "segunda", "terca", "quarta",
        "quinta", "sexta", "sabado", "domingo"
    )

    dia = dias[data_obj.weekday()]
    inicio_consulta, fim_consulta = intervalo_consulta(hora, duracao)

    disponibilidades = Disponibilidade.query.filter_by(
        veterinario_id=veterinario_id,
        dia_semana=dia
    ).all()

    for disponibilidade in disponibilidades:
        inicio = hora_em_minutos(disponibilidade.hora_inicio)
        fim = hora_em_minutos(disponibilidade.hora_fim)

        if inicio_consulta >= inicio and fim_consulta <= fim:
            return True

    return False


def existe_conflito_intervalo(
    consultas,
    hora,
    duracao,
):
    """Verifica sobreposição entre intervalos de consultas."""
    inicio_novo, fim_novo = intervalo_consulta(hora, duracao)

    for consulta in consultas:
        inicio_existente, fim_existente = intervalo_consulta(
            consulta.hora,
            consulta.duracao_minutos
        )

        if inicio_novo < fim_existente and inicio_existente < fim_novo:
            return True

    return False


def consulta_para_dict(consulta):
    """Converte uma consulta em dicionário para resposta JSON."""
    return {
        "id": consulta.id,
        "pet_id": consulta.pet_id,
        "veterinario_id": consulta.veterinario_id,
        "data": consulta.data.isoformat() if consulta.data else None,
        "hora": consulta.hora,
        "duracao_minutos": consulta.duracao_minutos,
        "motivo": consulta.motivo,
        "status": consulta.status,
    }


def existe_conflito_veterinario(
    veterinario_id,
    data_obj,
    hora_str,
    duracao,
    ignorar_id=None,
):
    """Verifica sobreposição de consultas do veterinário."""
    query = Consulta.query.filter(
        Consulta.veterinario_id == veterinario_id,
        Consulta.data == data_obj,
        Consulta.status != "Cancelada",
    )

    if ignorar_id is not None:
        query = query.filter(Consulta.id != ignorar_id)

    consultas = query.all()

    return existe_conflito_intervalo(consultas, hora_str, duracao)


def existe_conflito_pet(
    pet_id,
    data_obj,
    hora_str,
    duracao,
    ignorar_id=None,
):
    """Verifica sobreposição de consultas do pet."""
    query = Consulta.query.filter(
        Consulta.pet_id == pet_id,
        Consulta.data == data_obj,
        Consulta.status != "Cancelada",
    )

    if ignorar_id is not None:
        query = query.filter(Consulta.id != ignorar_id)

    consultas = query.all()

    return existe_conflito_intervalo(consultas, hora_str, duracao)


@consultas_bp.route("/consultas", methods=["POST"])
@jwt_required()
def cadastrar_consulta():
    dados = request.get_json()

    if not isinstance(dados, dict):
        return jsonify({"erro": "Envie um objeto JSON válido"}), 400

    pet_id = dados.get("pet_id")
    veterinario_id = dados.get("veterinario_id")
    data_str = dados.get("data")
    hora_str = dados.get("hora")
    motivo = dados.get("motivo")
    duracao = dados.get("duracao_minutos", 30)

    if (
        pet_id is None
        or veterinario_id is None
        or not data_str
        or not hora_str
    ):
        return jsonify({
            "erro": "pet_id, veterinario_id, data e hora são obrigatórios"
        }), 400

    if not inteiro_valido(pet_id) or not inteiro_valido(veterinario_id):
        return jsonify({
            "erro": "pet_id e veterinario_id devem ser números inteiros"
        }), 400

    pet = db.session.get(Pet, pet_id)

    if pet is None or pet.usuario_id != usuario_atual_id():
        return jsonify({"erro": "Pet não encontrado"}), 404

    veterinario = db.session.get(Veterinario, veterinario_id)

    if veterinario is None:
        return jsonify({"erro": "Veterinário não encontrado"}), 404

    data_obj = converter_data(data_str)

    if data_obj is None:
        return jsonify({
            "erro": "Data inválida. Use o formato AAAA-MM-DD"
        }), 400

    if domingo_nao_permitido(data_obj):
        return jsonify({
            "erro": "Não são permitidas consultas aos domingos"
        }), 400

    hora_formatada = normalizar_hora(hora_str)

    if hora_formatada is None:
        return jsonify({
            "erro": "Hora inválida. Use o formato HH:MM"
        }), 400

    if not inteiro_valido(duracao) or duracao not in DURACOES_PERMITIDAS:
        return jsonify({
            "erro": "Duração deve ser 30, 45 ou 60 minutos"
        }), 400

    if not veterinario_disponivel(
        veterinario_id, data_obj, hora_formatada, duracao
    ):
        return jsonify({
            "erro": "Consulta fora da disponibilidade do veterinário"
        }), 400

    if hora_formatada is None:
        return jsonify({
            "erro": "Hora inválida. Use o formato HH:MM"
        }), 400

    if existe_conflito_veterinario(
        veterinario_id, data_obj, hora_formatada, duracao
    ):
        return jsonify({
            "erro": "Veterinário já possui consulta agendada"
        }), 409

    if existe_conflito_pet(
        pet_id, data_obj, hora_formatada, duracao
    ):
        return jsonify({
            "erro": "Pet já possui consulta agendada"
        }), 409

    nova_consulta = Consulta(
        pet_id=pet_id,
        veterinario_id=veterinario_id,
        data=data_obj,
        hora=hora_formatada,
        duracao_minutos=duracao,
        motivo=motivo.strip() if isinstance(motivo, str) else motivo,
        status="Agendada",
    )

    db.session.add(nova_consulta)
    db.session.commit()

    return jsonify({
        "mensagem": "Consulta agendada com sucesso",
        "consulta": consulta_para_dict(nova_consulta),
    }), 201


@consultas_bp.route("/consultas", methods=["GET"])
@jwt_required()
def listar_consultas():
    pet_id = request.args.get("pet_id", type=int)
    veterinario_id = request.args.get("veterinario_id", type=int)
    data_filtro = request.args.get("data")
    status_filtro = request.args.get("status")

    query = (
        Consulta.query
        .join(Pet, Consulta.pet_id == Pet.id)
        .filter(Pet.usuario_id == usuario_atual_id())
    )

    if pet_id is not None:
        query = query.filter(Consulta.pet_id == pet_id)

    if veterinario_id is not None:
        query = query.filter(Consulta.veterinario_id == veterinario_id)

    if data_filtro:
        data_obj = converter_data(data_filtro)

        if data_obj:
            query = query.filter(Consulta.data == data_obj)

    if status_filtro:
        query = query.filter(
            Consulta.status.ilike(status_filtro.strip())
        )

    consultas = query.all()

    resultado = [
        consulta_para_dict(consulta)
        for consulta in consultas
    ]

    return jsonify(resultado), 200


@consultas_bp.route("/consultas/<int:id>", methods=["GET"])
@jwt_required()
def buscar_consulta(id):
    consulta = consulta_do_usuario(id, usuario_atual_id())

    if consulta is None:
        return jsonify({"erro": "Consulta não encontrada"}), 404

    return jsonify(consulta_para_dict(consulta)), 200


@consultas_bp.route("/consultas/<int:id>", methods=["PUT"])
@jwt_required()
def atualizar_consulta(id):
    consulta = consulta_do_usuario(id, usuario_atual_id())

    if consulta is None:
        return jsonify({"erro": "Consulta não encontrada"}), 404

    dados = request.get_json()

    if not isinstance(dados, dict) or not dados:
        return jsonify({"erro": "Envie um objeto JSON válido"}), 400

    novo_pet_id = consulta.pet_id
    novo_vet_id = consulta.veterinario_id
    nova_data = consulta.data
    nova_hora = consulta.hora
    novo_status = consulta.status
    novo_motivo = consulta.motivo
    nova_duracao = consulta.duracao_minutos

    if "pet_id" in dados:
        if not inteiro_valido(dados["pet_id"]):
            return jsonify({
                "erro": "pet_id deve ser um número inteiro"
            }), 400

        novo_pet = db.session.get(Pet, dados["pet_id"])

        if (
            novo_pet is None
            or novo_pet.usuario_id != usuario_atual_id()
        ):
            return jsonify({"erro": "Pet não encontrado"}), 404

        novo_pet_id = dados["pet_id"]

    if "veterinario_id" in dados:
        if not inteiro_valido(dados["veterinario_id"]):
            return jsonify({
                "erro": "veterinario_id deve ser um número inteiro"
            }), 400

        if db.session.get(Veterinario, dados["veterinario_id"]) is None:
            return jsonify({
                "erro": "Veterinário não encontrado"
            }), 404

        novo_vet_id = dados["veterinario_id"]

    if "data" in dados:
        data_convertida = converter_data(dados["data"])

        if data_convertida is None:
            return jsonify({
                "erro": "Data inválida. Use o formato AAAA-MM-DD"
            }), 400

        nova_data = data_convertida

    if "hora" in dados:
        hora_convertida = normalizar_hora(dados["hora"])

        if hora_convertida is None:
            return jsonify({
                "erro": "Hora inválida. Use o formato HH:MM"
            }), 400

        nova_hora = hora_convertida

    if "duracao_minutos" in dados:
        duracao_validada = dados["duracao_minutos"]

        if (
            not inteiro_valido(duracao_validada)
            or duracao_validada not in DURACOES_PERMITIDAS
        ):
            return jsonify({
                "erro": "Duração deve ser 30, 45 ou 60 minutos"
            }), 400

        nova_duracao = duracao_validada

    if "motivo" in dados:
        novo_motivo = (
            dados["motivo"].strip()
            if isinstance(dados["motivo"], str)
            else dados["motivo"]
        )

    if "status" in dados:
        status_validado = normalizar_status(dados["status"])

        if status_validado is None:
            return jsonify({
                "erro": (
                    f"Status inválido. Use: "
                    f"{', '.join(STATUS_PERMITIDOS)}"
                )
            }), 400

        novo_status = status_validado

    if novo_status != "Cancelada":
        if domingo_nao_permitido(nova_data):
            return jsonify({
                "erro": "Não são permitidas consultas aos domingos"
            }), 400

        if not veterinario_disponivel(
            novo_vet_id, nova_data, nova_hora, nova_duracao
        ):
            return jsonify({
                "erro": "Consulta fora da disponibilidade do veterinário"
            }), 400

        if existe_conflito_veterinario(
            novo_vet_id, nova_data, nova_hora, nova_duracao,
            ignorar_id=id
        ):
            return jsonify({
                "erro": "Veterinário já possui consulta agendada"
            }), 409

        if existe_conflito_pet(
            novo_pet_id, nova_data, nova_hora, nova_duracao,
            ignorar_id=id
        ):
            return jsonify({
                "erro": "Pet já possui consulta agendada"
            }), 409

    consulta.pet_id = novo_pet_id
    consulta.veterinario_id = novo_vet_id
    consulta.data = nova_data
    consulta.hora = nova_hora
    consulta.duracao_minutos = nova_duracao
    consulta.motivo = novo_motivo
    consulta.status = novo_status

    db.session.commit()

    return jsonify({
        "mensagem": "Consulta atualizada com sucesso",
        "consulta": consulta_para_dict(consulta),
    }), 200


@consultas_bp.route(
    "/consultas/<int:id>/remarcar",
    methods=["PUT", "PATCH"],
)
@jwt_required()
def remarcar_consulta(id):
    consulta = consulta_do_usuario(id, usuario_atual_id())

    if consulta is None:
        return jsonify({"erro": "Consulta não encontrada"}), 404

    if consulta.status == "Cancelada":
        return jsonify({
            "erro": "Não é possível remarcar uma consulta cancelada"
        }), 400

    dados = request.get_json()

    if not isinstance(dados, dict) or not dados:
        return jsonify({"erro": "Envie um objeto JSON válido"}), 400

    nova_data_str = dados.get("data")
    nova_hora_str = dados.get("hora")

    if not nova_data_str and not nova_hora_str:
        return jsonify({
            "erro": "Informe ao menos a data ou hora para remarcar"
        }), 400

    nova_data = consulta.data

    if nova_data_str is not None:
        data_convertida = converter_data(nova_data_str)

        if data_convertida is None:
            return jsonify({
                "erro": "Data inválida. Use o formato AAAA-MM-DD"
            }), 400

        nova_data = data_convertida

    if domingo_nao_permitido(nova_data):
        return jsonify({
            "erro": "Não são permitidas consultas aos domingos"
        }), 400

    nova_hora = consulta.hora

    if nova_hora_str is not None:
        hora_convertida = normalizar_hora(nova_hora_str)

        if hora_convertida is None:
            return jsonify({
                "erro": "Hora inválida. Use o formato HH:MM"
            }), 400

        nova_hora = hora_convertida

    if not veterinario_disponivel(
        consulta.veterinario_id,
        nova_data,
        nova_hora,
        consulta.duracao_minutos,
    ):
        return jsonify({
            "erro": "Consulta fora da disponibilidade do veterinário"
        }), 400

    if existe_conflito_veterinario(
        consulta.veterinario_id,
        nova_data,
        nova_hora,
        consulta.duracao_minutos,
        ignorar_id=id,
    ):
        return jsonify({
            "erro": "Veterinário já possui consulta agendada"
        }), 409

    if existe_conflito_pet(
        consulta.pet_id,
        nova_data,
        nova_hora,
        consulta.duracao_minutos,
        ignorar_id=id,
    ):
        return jsonify({
            "erro": "Pet já possui consulta agendada"
        }), 409

    consulta.data = nova_data
    consulta.hora = nova_hora
    consulta.status = "Remarcada"

    db.session.commit()

    return jsonify({
        "mensagem": "Consulta remarcada com sucesso",
        "consulta": consulta_para_dict(consulta),
    }), 200


@consultas_bp.route(
    "/consultas/<int:id>/cancelar",
    methods=["PUT", "PATCH", "POST"],
)
@jwt_required()
def cancelar_consulta(id):
    consulta = consulta_do_usuario(id, usuario_atual_id())

    if consulta is None:
        return jsonify({"erro": "Consulta não encontrada"}), 404

    if consulta.status == "Cancelada":
        return jsonify({"erro": "Consulta já está cancelada"}), 400

    consulta.status = "Cancelada"
    db.session.commit()

    return jsonify({
        "mensagem": "Consulta cancelada com sucesso",
        "consulta": consulta_para_dict(consulta),
    }), 200


@consultas_bp.route("/consultas/<int:id>", methods=["DELETE"])
@jwt_required()
def excluir_consulta(id):
    consulta = consulta_do_usuario(id, usuario_atual_id())

    if consulta is None:
        return jsonify({"erro": "Consulta não encontrada"}), 404

    db.session.delete(consulta)
    db.session.commit()

    return jsonify({
        "mensagem": "Consulta excluída com sucesso"
    }), 200
