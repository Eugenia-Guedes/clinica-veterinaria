import os
from datetime import timedelta

from flask import Flask, jsonify, render_template, send_from_directory
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

from extensions import db, jwt

# Importacao dos modelos
from models.usuario import Usuario
from models.veterinario import Veterinario
from models.disponibilidade import Disponibilidade
from models.pet import Pet
from models.consulta import Consulta

# Importacao das rotas
from routes.usuarios import usuarios_bp
from routes.routes.veterinarios import veterinarios_bp
from routes.routes.disponibilidade import disponibilidade_bp
from routes.routes.pets import pets_bp
from routes.consultas import consultas_bp


def create_app(config=None):
    app = Flask(__name__)

    app.config.update(
        SQLALCHEMY_DATABASE_URI=os.getenv(
            "DATABASE_URL",
            "sqlite:///clinica.db"
        ),
        SQLALCHEMY_TRACK_MODIFICATIONS=False,
        JWT_SECRET_KEY=os.getenv("JWT_SECRET_KEY"),
        JWT_ACCESS_TOKEN_EXPIRES=timedelta(hours=1),
        DEBUG=os.getenv("FLASK_DEBUG", "false").lower() == "true",
    )

    if config:
        app.config.update(config)

    # Validacao obrigatoria da chave JWT
    jwt_secret = app.config.get("JWT_SECRET_KEY")

    if not isinstance(jwt_secret, str) or len(jwt_secret) < 32:
        raise RuntimeError(
            "JWT_SECRET_KEY deve estar configurada "
            "e possuir pelo menos 32 caracteres."
        )

    CORS(app)

    db.init_app(app)
    jwt.init_app(app)

    app.register_blueprint(usuarios_bp)
    app.register_blueprint(veterinarios_bp)
    app.register_blueprint(disponibilidade_bp)
    app.register_blueprint(pets_bp)
    app.register_blueprint(consultas_bp)

    # Tratamento global de erros HTTP
    @app.errorhandler(HTTPException)
    def tratar_erro_http(error):
        resposta = error.get_response()
        resposta.data = jsonify({
            "erro": error.description
        }).get_data()
        resposta.content_type = "application/json"
        return resposta

    # Tratamento de erros internos inesperados
    @app.errorhandler(Exception)
    def tratar_erro_interno(error):
        app.logger.exception("Erro interno não tratado")
        return jsonify({
            "erro": "Erro interno do servidor"
        }), 500

    @app.get("/")
    def inicio():
        return jsonify(
            mensagem="API da Clinica Veterinaria UNIESP funcionando!"
        )

    # Documentacao Swagger UI
    @app.get("/docs")
    @app.get("/docs/")
    def documentacao_swagger():
        return render_template("swagger.html")

    # Especificacao OpenAPI
    @app.get("/openapi.yaml")
    def especificacao_openapi():
        return send_from_directory(
            os.path.join(app.root_path, "docs"),
            "openapi.yaml",
            mimetype="application/yaml"
        )

    with app.app_context():
        db.create_all()

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=app.config["DEBUG"])
