import pytest

from app import create_app
from extensions import db


@pytest.fixture
def client():
    app = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
        "JWT_SECRET_KEY": "chave-segura-exclusiva-para-testes-uniesp-2026",
    })

    with app.app_context():
        db.create_all()

    with app.test_client() as client:
        yield client

    with app.app_context():
        db.session.remove()
        db.drop_all()


SENHA = "senhaSegura123"


def criar_tutor(client, email="tutor@teste.com"):
    resposta = client.post("/usuarios", json={
        "nome": "Tutor Teste",
        "email": email,
        "telefone": "83999999999",
        "senha": SENHA,
    })

    assert resposta.status_code == 201
    return resposta.json["usuario"]["id"]


def login(client, email="tutor@teste.com"):
    resposta = client.post("/login", json={
        "email": email,
        "senha": SENHA,
    })

    assert resposta.status_code == 200

    return {
        "Authorization": "Bearer " + resposta.json["access_token"]
    }


def criar_pet(client, usuario_id=None, headers=None, **campos):
    dados = {
        "nome": "Rex",
        "especie": "Cachorro",
        "raca": "Golden Retriever",
        "sexo": "Macho",
        "data_nascimento": "2022-05-10",
    }

    if usuario_id is not None:
        dados["usuario_id"] = usuario_id

    dados.update(campos)

    return client.post(
        "/pets",
        json=dados,
        headers=headers,
    )


# ---------- AUTENTICACAO ----------

def test_criar_pet_sem_token(client):
    resposta = client.post("/pets", json={
        "nome": "Rex",
        "especie": "Cachorro",
        "sexo": "Macho",
    })

    assert resposta.status_code == 401


def test_listar_pets_sem_token(client):
    assert client.get("/pets").status_code == 401


def test_buscar_pet_sem_token(client):
    assert client.get("/pets/1").status_code == 401


def test_atualizar_pet_sem_token(client):
    assert client.put("/pets/1", json={"nome": "Rex"}).status_code == 401


def test_excluir_pet_sem_token(client):
    assert client.delete("/pets/1").status_code == 401


# ---------- POST /pets ----------

def test_criar_pet_com_sucesso(client):
    tutor_id = criar_tutor(client)
    headers = login(client)

    resposta = criar_pet(
        client,
        usuario_id=tutor_id,
        headers=headers,
    )

    assert resposta.status_code == 201

    pet = resposta.json["pet"]

    assert pet["id"] is not None
    assert pet["nome"] == "Rex"
    assert pet["data_nascimento"] == "2022-05-10"
    assert pet["usuario_id"] == tutor_id


def test_criar_pet_sem_campos_opcionais(client):
    tutor_id = criar_tutor(client)
    headers = login(client)

    resposta = client.post("/pets", json={
        "nome": "Mia",
        "especie": "Gato",
        "sexo": "Femea",
    }, headers=headers)

    assert resposta.status_code == 201
    assert resposta.json["pet"]["raca"] is None
    assert resposta.json["pet"]["data_nascimento"] is None
    assert resposta.json["pet"]["usuario_id"] == tutor_id


def test_criar_pet_sem_dados(client):
    criar_tutor(client)
    headers = login(client)

    resposta = client.post("/pets", json={}, headers=headers)

    assert resposta.status_code == 400


def test_criar_pet_sem_campos_obrigatorios(client):
    criar_tutor(client)
    headers = login(client)

    resposta = client.post(
        "/pets",
        json={"nome": "Sem especie"},
        headers=headers,
    )

    assert resposta.status_code == 400
    assert "erro" in resposta.json


def test_criar_pet_tentando_usar_outro_tutor(client):
    tutor_1 = criar_tutor(client, "tutor1@teste.com")
    tutor_2 = criar_tutor(client, "tutor2@teste.com")

    headers = login(client, "tutor1@teste.com")

    resposta = criar_pet(
        client,
        usuario_id=tutor_2,
        headers=headers,
    )

    assert resposta.status_code == 403


def test_criar_pet_com_usuario_id_em_texto(client):
    criar_tutor(client)
    headers = login(client)

    resposta = criar_pet(
        client,
        usuario_id="abc",
        headers=headers,
    )

    assert resposta.status_code == 400


def test_criar_pet_com_data_invalida(client):
    criar_tutor(client)
    headers = login(client)

    resposta = criar_pet(
        client,
        headers=headers,
        data_nascimento="10/05/2022",
    )

    assert resposta.status_code == 400


# ---------- GET /pets ----------

def test_listar_pets_apenas_do_tutor_autenticado(client):
    criar_tutor(client, "tutor1@teste.com")
    criar_tutor(client, "tutor2@teste.com")

    headers_tutor_1 = login(client, "tutor1@teste.com")
    headers_tutor_2 = login(client, "tutor2@teste.com")

    criar_pet(
        client,
        headers=headers_tutor_1,
        nome="Rex",
    )

    criar_pet(
        client,
        headers=headers_tutor_1,
        nome="Thor",
    )

    criar_pet(
        client,
        headers=headers_tutor_2,
        nome="Mia",
    )

    resposta_tutor_1 = client.get(
        "/pets",
        headers=headers_tutor_1,
    )

    resposta_tutor_2 = client.get(
        "/pets",
        headers=headers_tutor_2,
    )

    assert resposta_tutor_1.status_code == 200
    assert resposta_tutor_2.status_code == 200

    assert len(resposta_tutor_1.json) == 2
    assert len(resposta_tutor_2.json) == 1

    nomes_tutor_1 = {
        pet["nome"]
        for pet in resposta_tutor_1.json
    }

    nomes_tutor_2 = {
        pet["nome"]
        for pet in resposta_tutor_2.json
    }

    assert nomes_tutor_1 == {"Rex", "Thor"}
    assert nomes_tutor_2 == {"Mia"}


def test_listar_pets_com_usuario_id_proprio(client):
    tutor_id = criar_tutor(client)
    headers = login(client)

    criar_pet(
        client,
        usuario_id=tutor_id,
        headers=headers,
    )

    resposta = client.get(
        f"/pets?usuario_id={tutor_id}",
        headers=headers,
    )

    assert resposta.status_code == 200
    assert len(resposta.json) == 1


def test_listar_pets_de_outro_tutor_e_bloqueado(client):
    tutor_1 = criar_tutor(client, "tutor1@teste.com")
    tutor_2 = criar_tutor(client, "tutor2@teste.com")

    headers = login(client, "tutor1@teste.com")

    resposta = client.get(
        f"/pets?usuario_id={tutor_2}",
        headers=headers,
    )

    assert resposta.status_code == 403


# ---------- GET /pets/<id> ----------

def test_buscar_pet_por_id(client):
    tutor_id = criar_tutor(client)
    headers = login(client)

    pet_id = criar_pet(
        client,
        usuario_id=tutor_id,
        headers=headers,
    ).json["pet"]["id"]

    resposta = client.get(
        f"/pets/{pet_id}",
        headers=headers,
    )

    assert resposta.status_code == 200
    assert resposta.json["nome"] == "Rex"


def test_buscar_pet_de_outro_tutor(client):
    tutor_1 = criar_tutor(client, "tutor1@teste.com")
    criar_tutor(client, "tutor2@teste.com")

    headers_tutor_1 = login(client, "tutor1@teste.com")
    headers_tutor_2 = login(client, "tutor2@teste.com")

    pet_id = criar_pet(
        client,
        usuario_id=tutor_1,
        headers=headers_tutor_1,
    ).json["pet"]["id"]

    resposta = client.get(
        f"/pets/{pet_id}",
        headers=headers_tutor_2,
    )

    assert resposta.status_code == 404


def test_buscar_pet_inexistente(client):
    criar_tutor(client)
    headers = login(client)

    resposta = client.get("/pets/999", headers=headers)

    assert resposta.status_code == 404
    assert resposta.json["erro"] == "Pet nao encontrado"


# ---------- PUT /pets/<id> ----------

def test_atualizar_pet_parcialmente(client):
    tutor_id = criar_tutor(client)
    headers = login(client)

    pet_id = criar_pet(
        client,
        usuario_id=tutor_id,
        headers=headers,
    ).json["pet"]["id"]

    resposta = client.put(
        f"/pets/{pet_id}",
        json={
            "nome": "Rex Jr.",
            "data_nascimento": "2022-06-15",
        },
        headers=headers,
    )

    assert resposta.status_code == 200

    pet = resposta.json["pet"]

    assert pet["nome"] == "Rex Jr."
    assert pet["data_nascimento"] == "2022-06-15"
    assert pet["raca"] == "Golden Retriever"


def test_nao_permitir_transferir_pet(client):
    tutor_1 = criar_tutor(client, "tutor1@teste.com")
    tutor_2 = criar_tutor(client, "tutor2@teste.com")

    headers = login(client, "tutor1@teste.com")

    pet_id = criar_pet(
        client,
        usuario_id=tutor_1,
        headers=headers,
    ).json["pet"]["id"]

    resposta = client.put(
        f"/pets/{pet_id}",
        json={"usuario_id": tutor_2},
        headers=headers,
    )

    assert resposta.status_code == 400

    resposta_busca = client.get(
        f"/pets/{pet_id}",
        headers=headers,
    )

    assert resposta_busca.status_code == 200
    assert resposta_busca.json["usuario_id"] == tutor_1


def test_atualizar_pet_de_outro_tutor(client):
    tutor_1 = criar_tutor(client, "tutor1@teste.com")
    criar_tutor(client, "tutor2@teste.com")

    headers_tutor_1 = login(client, "tutor1@teste.com")
    headers_tutor_2 = login(client, "tutor2@teste.com")

    pet_id = criar_pet(
        client,
        usuario_id=tutor_1,
        headers=headers_tutor_1,
    ).json["pet"]["id"]

    resposta = client.put(
        f"/pets/{pet_id}",
        json={"nome": "Alterado"},
        headers=headers_tutor_2,
    )

    assert resposta.status_code == 404


def test_atualizar_pet_com_dados_invalidos(client):
    tutor_id = criar_tutor(client)
    headers = login(client)

    pet_id = criar_pet(
        client,
        usuario_id=tutor_id,
        headers=headers,
    ).json["pet"]["id"]

    url = f"/pets/{pet_id}"

    assert client.put(
        url,
        json={},
        headers=headers,
    ).status_code == 400

    assert client.put(
        url,
        json={"nome": ""},
        headers=headers,
    ).status_code == 400

    assert client.put(
        url,
        json={"data_nascimento": "abc"},
        headers=headers,
    ).status_code == 400

    assert client.put(
        url,
        json={"usuario_id": "abc"},
        headers=headers,
    ).status_code == 400

    assert client.put(
        url,
        json={"usuario_id": 999},
        headers=headers,
    ).status_code == 400

    resposta = client.get(url, headers=headers)

    assert resposta.json["nome"] == "Rex"


def test_atualizar_pet_inexistente(client):
    criar_tutor(client)
    headers = login(client)

    resposta = client.put(
        "/pets/999",
        json={"nome": "Thor"},
        headers=headers,
    )

    assert resposta.status_code == 404


# ---------- DELETE /pets/<id> ----------

def test_excluir_pet(client):
    tutor_id = criar_tutor(client)
    headers = login(client)

    pet_id = criar_pet(
        client,
        usuario_id=tutor_id,
        headers=headers,
    ).json["pet"]["id"]

    resposta = client.delete(
        f"/pets/{pet_id}",
        headers=headers,
    )

    assert resposta.status_code == 200

    resposta_busca = client.get(
        f"/pets/{pet_id}",
        headers=headers,
    )

    assert resposta_busca.status_code == 404


def test_excluir_pet_de_outro_tutor(client):
    tutor_1 = criar_tutor(client, "tutor1@teste.com")
    criar_tutor(client, "tutor2@teste.com")

    headers_tutor_1 = login(client, "tutor1@teste.com")
    headers_tutor_2 = login(client, "tutor2@teste.com")

    pet_id = criar_pet(
        client,
        usuario_id=tutor_1,
        headers=headers_tutor_1,
    ).json["pet"]["id"]

    resposta = client.delete(
        f"/pets/{pet_id}",
        headers=headers_tutor_2,
    )

    assert resposta.status_code == 404

    resposta_busca = client.get(
        f"/pets/{pet_id}",
        headers=headers_tutor_1,
    )

    assert resposta_busca.status_code == 200


def test_excluir_pet_inexistente(client):
    criar_tutor(client)
    headers = login(client)

    resposta = client.delete(
        "/pets/999",
        headers=headers,
    )

    assert resposta.status_code == 404


# ---------- INTEGRACAO COM USUARIOS ----------

def test_excluir_tutor_exclui_os_pets_dele(client):
    tutor_id = criar_tutor(client)
    headers = login(client)

    pet_id = criar_pet(
        client,
        usuario_id=tutor_id,
        headers=headers,
    ).json["pet"]["id"]

    resposta = client.delete(
        f"/usuarios/{tutor_id}",
        headers=headers,
    )

    assert resposta.status_code == 200

    resposta_pet = client.get(
        f"/pets/{pet_id}",
        headers=headers,
    )

    assert resposta_pet.status_code == 404

    resposta_lista = client.get(
        "/pets",
        headers=headers,
    )

    assert resposta_lista.status_code == 200
    assert resposta_lista.json == []
