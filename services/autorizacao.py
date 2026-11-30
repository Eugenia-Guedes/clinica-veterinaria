from functools import wraps

from flask import jsonify
from flask_jwt_extended import get_jwt_identity, jwt_required

from extensions import db
from models.usuario import Usuario


def admin_required():
    def decorator(func):
        @wraps(func)
        @jwt_required()
        def wrapper(*args, **kwargs):
            identidade = get_jwt_identity()

            try:
                usuario_id = int(identidade)
            except (TypeError, ValueError):
                return jsonify(erro="Identidade invalida"), 401

            usuario = db.session.get(Usuario, usuario_id)

            if usuario is None:
                return jsonify(erro="Usuario nao encontrado"), 401

            if usuario.perfil != "admin":
                return jsonify(erro="Acesso restrito a administradores"), 403

            return func(*args, **kwargs)

        return wrapper

    return decorator
