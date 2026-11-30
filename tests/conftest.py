import pytest

from app import create_app
from extensions import db


@pytest.fixture
def app():
    """
    Cria uma aplicação isolada para cada teste.

    Utiliza SQLite em memória para impedir que os testes
    alterem o banco de dados utilizado pela aplicação.
    """

    app = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
        "JWT_SECRET_KEY": (
            "chave-segura-exclusiva-para-testes-uniesp-2026"
        ),
    })

    with app.app_context():
        db.create_all()

    yield app

    with app.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """
    Disponibiliza um cliente HTTP para testar as rotas da API.
    """

    return app.test_client()

@pytest.fixture
def admin_client(client, app):
    """Cliente autenticado como administrador para testes administrativos."""

    resposta = client.post("/usuarios", json={
        "nome": "Administrador Teste",
        "email": "admin@teste.com",
        "telefone": "83999999999",
        "senha": "AdminTeste123",
    })

    assert resposta.status_code == 201, resposta.get_json()

    with app.app_context():
        from models.usuario import Usuario

        administrador = db.session.query(Usuario).filter_by(
            email="admin@teste.com"
        ).first()

        administrador.perfil = "admin"
        db.session.commit()

    resposta_login = client.post("/login", json={
        "email": "admin@teste.com",
        "senha": "AdminTeste123",
    })

    assert resposta_login.status_code == 200, resposta_login.get_json()

    client.environ_base["HTTP_AUTHORIZATION"] = (
        f"Bearer {resposta_login.json['access_token']}"
    )

    return client
