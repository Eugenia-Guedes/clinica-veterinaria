from datetime import date

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from extensions import db
from models.pet import Pet
from models.usuario import Usuario


pets_bp = Blueprint("pets", __name__)


def usuario_id_autenticado():
    """Retorna o ID do usuario autenticado pelo JWT."""
    return int(get_jwt_identity())


def converter_data(texto):
    """Converte AAAA-MM-DD em date. Retorna None se vazio."""
    if not texto:
        return None

    return date.fromisoformat(texto)


def pet_para_dict(pet):
    return {
        "id": pet.id,
        "nome": pet.nome,
        "especie": pet.especie,
        "raca": pet.raca,
        "sexo": pet.sexo,
        "data_nascimento": (
            pet.data_nascimento.isoformat()
            if pet.data_nascimento
            else None
        ),
        "usuario_id": pet.usuario_id,
    }


def buscar_pet_do_usuario(pet_id, usuario_id):
    """Busca um pet pertencente ao usuario autenticado."""
    return Pet.query.filter_by(
        id=pet_id,
        usuario_id=usuario_id
    ).first()


# ---------- POST /pets ----------

@pets_bp.route("/pets", methods=["POST"])
@jwt_required()
def cadastrar_pet():
    dados = request.get_json()

    if not dados:
        return jsonify({"erro": "Dados nao enviados"}), 400

    nome = dados.get("nome")
    especie = dados.get("especie")
    raca = dados.get("raca")
    sexo = dados.get("sexo")

    usuario_id = usuario_id_autenticado()

    # O usuario_id enviado pelo cliente nao pode determinar
    # a propriedade do pet.
    usuario_id_enviado = dados.get("usuario_id")

    if usuario_id_enviado is not None:
        if not isinstance(usuario_id_enviado, int):
            return jsonify({
                "erro": "usuario_id deve ser um numero inteiro"
            }), 400

        if usuario_id_enviado != usuario_id:
            return jsonify({
                "erro": "Nao e permitido cadastrar pet para outro tutor"
            }), 403

    if not nome or not especie or not sexo:
        return jsonify({
            "erro": "Nome, especie e sexo sao obrigatorios"
        }), 400

    tutor = db.session.get(Usuario, usuario_id)

    if not tutor:
        return jsonify({"erro": "Usuario autenticado nao encontrado"}), 404

    try:
        data_nascimento = converter_data(
            dados.get("data_nascimento")
        )
    except (ValueError, TypeError):
        return jsonify({
            "erro": "Data de nascimento invalida. Use o formato AAAA-MM-DD"
        }), 400

    novo_pet = Pet(
        nome=nome,
        especie=especie,
        raca=raca,
        sexo=sexo,
        data_nascimento=data_nascimento,
        usuario_id=usuario_id,
    )

    db.session.add(novo_pet)
    db.session.commit()

    return jsonify({
        "mensagem": "Pet cadastrado com sucesso",
        "pet": pet_para_dict(novo_pet),
    }), 201


# ---------- GET /pets ----------

@pets_bp.route("/pets", methods=["GET"])
@jwt_required()
def listar_pets():
    usuario_id = usuario_id_autenticado()
    usuario = db.session.get(Usuario, usuario_id)

    if usuario is None:
        return jsonify([]), 200

    usuario_id_filtro = request.args.get("usuario_id", type=int)

    if usuario.perfil == "admin":
        consulta = Pet.query

        if usuario_id_filtro is not None:
            tutor = db.session.get(Usuario, usuario_id_filtro)

            if tutor is None or tutor.perfil != "tutor":
                return jsonify({"erro": "Tutor nao encontrado"}), 404

            consulta = consulta.filter_by(usuario_id=usuario_id_filtro)
    else:
        if (
            usuario_id_filtro is not None
            and usuario_id_filtro != usuario_id
        ):
            return jsonify({
                "erro": "Nao e permitido consultar pets de outro tutor"
            }), 403

        consulta = Pet.query.filter_by(usuario_id=usuario_id)

    pets = consulta.order_by(Pet.nome.asc()).all()

    return jsonify([
        pet_para_dict(pet)
        for pet in pets
    ]), 200


# ---------- GET /pets/<id> ----------

@pets_bp.route("/pets/<int:id>", methods=["GET"])
@jwt_required()
def buscar_pet(id):
    usuario_id = usuario_id_autenticado()

    pet = buscar_pet_do_usuario(id, usuario_id)

    if not pet:
        return jsonify({"erro": "Pet nao encontrado"}), 404

    return jsonify(pet_para_dict(pet)), 200


# ---------- PUT /pets/<id> ----------

@pets_bp.route("/pets/<int:id>", methods=["PUT"])
@jwt_required()
def atualizar_pet(id):
    usuario_id = usuario_id_autenticado()

    pet = buscar_pet_do_usuario(id, usuario_id)

    if not pet:
        return jsonify({"erro": "Pet nao encontrado"}), 404

    dados = request.get_json()

    if not dados:
        return jsonify({"erro": "Dados nao enviados"}), 400

    # A propriedade do pet nao pode ser alterada pela API.
    if "usuario_id" in dados:
        return jsonify({
            "erro": "Nao e permitido alterar o tutor do pet"
        }), 400

    if "nome" in dados:
        if not dados["nome"]:
            return jsonify({
                "erro": "O nome nao pode ficar vazio"
            }), 400

        pet.nome = dados["nome"]

    if "especie" in dados:
        if not dados["especie"]:
            return jsonify({
                "erro": "A especie nao pode ficar vazia"
            }), 400

        pet.especie = dados["especie"]

    if "sexo" in dados:
        if not dados["sexo"]:
            return jsonify({
                "erro": "O sexo nao pode ficar vazio"
            }), 400

        pet.sexo = dados["sexo"]

    if "raca" in dados:
        pet.raca = dados["raca"]

    if "data_nascimento" in dados:
        try:
            pet.data_nascimento = converter_data(
                dados["data_nascimento"]
            )
        except (ValueError, TypeError):
            return jsonify({
                "erro": "Data de nascimento invalida. Use o formato AAAA-MM-DD"
            }), 400

    db.session.commit()

    return jsonify({
        "mensagem": "Pet atualizado com sucesso",
        "pet": pet_para_dict(pet),
    }), 200


# ---------- DELETE /pets/<id> ----------

@pets_bp.route("/pets/<int:id>", methods=["DELETE"])
@jwt_required()
def excluir_pet(id):
    usuario_id = usuario_id_autenticado()

    pet = buscar_pet_do_usuario(id, usuario_id)

    if not pet:
        return jsonify({"erro": "Pet nao encontrado"}), 404

    db.session.delete(pet)
    db.session.commit()

    return jsonify({
        "mensagem": "Pet excluido com sucesso"
    }), 200
