import pytest

from app import create_app
from extensions import db


# ---------- PREPARAÇÃO ----------

@pytest.fixture
def client():
    app = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
        "JWT_SECRET_KEY": "chave-segura-exclusiva-para-testes-uniesp-2026",
    })
    with app.test_client() as client:
        yield client
    with app.app_context():
        db.session.remove()
        db.drop_all()


def autenticar_admin(client):
    email_admin = "admin.vet@teste.com"

    from models.usuario import Usuario

    with client.application.app_context():
        administrador = Usuario.query.filter_by(email=email_admin).first()

        if administrador is None:
            resposta = client.post("/usuarios", json={
                "nome": "Administrador Teste",
                "email": email_admin,
                "telefone": "83999999999",
                "senha": "AdminTeste123",
            })
            assert resposta.status_code == 201, resposta.get_json()
            administrador = Usuario.query.filter_by(email=email_admin).first()

        administrador.perfil = "admin"
        db.session.commit()

    resposta_login = client.post("/login", json={
        "email": email_admin,
        "senha": "AdminTeste123",
    })
    assert resposta_login.status_code == 200, resposta_login.get_json()

    token = resposta_login.get_json()["access_token"]
    client.environ_base["HTTP_AUTHORIZATION"] = f"Bearer {token}"


def criar_veterinario(client, nome="Dra. Laura", especialidade="Clinica Geral"):
    autenticar_admin(client)

    resposta = client.post("/veterinarios", json={
        "nome": nome,
        "especialidade": especialidade,
    })

    assert resposta.status_code == 201, resposta.get_json()
    return resposta.get_json()["veterinario"]["id"]


def criar_disponibilidade(client, veterinario_id, **campos):
    """Cadastra uma disponibilidade com dados padr?o."""
    autenticar_admin(client)

    dados = {
        "veterinario_id": veterinario_id,
        "dia_semana": "segunda",
        "hora_inicio": "08:00",
        "hora_fim": "12:00",
    }
    dados.update(campos)
    return client.post("/disponibilidade", json=dados)


# ---------- POST /disponibilidade ----------

def test_criar_disponibilidade_com_sucesso(client):
    vet_id = criar_veterinario(client)

    resposta = criar_disponibilidade(client, vet_id)

    assert resposta.status_code == 201
    item = resposta.json["disponibilidade"]
    assert item["id"] is not None
    assert item["veterinario_id"] == vet_id
    assert item["dia_semana"] == "segunda"
    assert item["hora_inicio"] == "08:00"
    assert item["hora_fim"] == "12:00"


def test_criar_normaliza_dia_com_acento_e_hora_sem_zero(client):
    vet_id = criar_veterinario(client)

    resposta = criar_disponibilidade(
        client, vet_id, dia_semana="Terça", hora_inicio="8:00", hora_fim="12:00"
    )

    assert resposta.status_code == 201
    assert resposta.json["disponibilidade"]["dia_semana"] == "terca"
    assert resposta.json["disponibilidade"]["hora_inicio"] == "08:00"


def test_criar_sem_dados_retorna_400(client):
    autenticar_admin(client)
    resposta = client.post("/disponibilidade", json={})

    assert resposta.status_code == 400


def test_criar_com_campo_obrigatorio_faltando_retorna_400(client):
    vet_id = criar_veterinario(client)

    resposta = client.post("/disponibilidade", json={
        "veterinario_id": vet_id,
        "dia_semana": "segunda",
        "hora_inicio": "08:00",
    })

    assert resposta.status_code == 400


def test_criar_com_veterinario_id_em_texto_retorna_400(client):
    resposta = criar_disponibilidade(client, "Laura")

    assert resposta.status_code == 400


def test_criar_com_dia_invalido_retorna_400(client):
    vet_id = criar_veterinario(client)

    resposta = criar_disponibilidade(client, vet_id, dia_semana="feriado")

    assert resposta.status_code == 400


def test_criar_com_hora_invalida_retorna_400(client):
    vet_id = criar_veterinario(client)

    resposta = criar_disponibilidade(client, vet_id, hora_inicio="25:00")

    assert resposta.status_code == 400


def test_criar_com_inicio_depois_do_fim_retorna_400(client):
    vet_id = criar_veterinario(client)

    resposta = criar_disponibilidade(
        client, vet_id, hora_inicio="14:00", hora_fim="10:00"
    )

    assert resposta.status_code == 400


def test_criar_para_veterinario_inexistente_retorna_404(client):
    resposta = criar_disponibilidade(client, 999)

    assert resposta.status_code == 404


def test_criar_duplicada_no_mesmo_dia_retorna_409(client):
    vet_id = criar_veterinario(client)
    criar_disponibilidade(client, vet_id)

    resposta = criar_disponibilidade(client, vet_id)

    assert resposta.status_code == 409


def test_mesmo_dia_para_veterinarios_diferentes_e_permitido(client):
    vet1 = criar_veterinario(client, nome="Dra. Laura")
    vet2 = criar_veterinario(client, nome="Dr. Carlos")

    assert criar_disponibilidade(client, vet1).status_code == 201
    assert criar_disponibilidade(client, vet2).status_code == 201


# ---------- GET /disponibilidade ----------

def test_listar_disponibilidades(client):
    vet_id = criar_veterinario(client)
    criar_disponibilidade(client, vet_id, dia_semana="segunda")
    criar_disponibilidade(client, vet_id, dia_semana="terca")

    resposta = client.get("/disponibilidade")

    assert resposta.status_code == 200
    assert len(resposta.json) == 2


def test_listar_filtrando_por_veterinario(client):
    vet1 = criar_veterinario(client, nome="Dra. Laura")
    vet2 = criar_veterinario(client, nome="Dr. Carlos")

    criar_disponibilidade(client, vet1)
    criar_disponibilidade(client, vet2)

    resposta = client.get(f"/disponibilidade?veterinario_id={vet1}")

    assert resposta.status_code == 200
    assert len(resposta.json) == 1
    assert resposta.json[0]["veterinario_id"] == vet1


def test_buscar_por_id(client):
    vet_id = criar_veterinario(client)
    id_ = criar_disponibilidade(client, vet_id).json["disponibilidade"]["id"]

    resposta = client.get(f"/disponibilidade/{id_}")

    assert resposta.status_code == 200
    assert resposta.json["id"] == id_


def test_buscar_id_inexistente_retorna_404(client):
    resposta = client.get("/disponibilidade/999")

    assert resposta.status_code == 404


# ---------- PUT /disponibilidade/<id> ----------

def test_atualizar_horario(client):
    vet_id = criar_veterinario(client)
    id_ = criar_disponibilidade(client, vet_id).json["disponibilidade"]["id"]

    resposta = client.put(f"/disponibilidade/{id_}", json={"hora_fim": "18:00"})

    assert resposta.status_code == 200
    assert resposta.json["disponibilidade"]["hora_fim"] == "18:00"
    assert resposta.json["disponibilidade"]["hora_inicio"] == "08:00"


def test_atualizar_com_horario_invalido_retorna_400(client):
    vet_id = criar_veterinario(client)
    id_ = criar_disponibilidade(client, vet_id).json["disponibilidade"]["id"]

    resposta = client.put(f"/disponibilidade/{id_}", json={"hora_fim": "07:00"})

    assert resposta.status_code == 400


def test_atualizar_para_outro_periodo_no_mesmo_dia_e_permitido(client):
    vet_id = criar_veterinario(client)
    criar_disponibilidade(client, vet_id, dia_semana="segunda")

    id_terca = criar_disponibilidade(
        client, vet_id, dia_semana="terca",
        hora_inicio="13:00", hora_fim="17:00"
    ).json["disponibilidade"]["id"]

    resposta = client.put(
        f"/disponibilidade/{id_terca}", json={"dia_semana": "segunda"}
    )

    assert resposta.status_code == 200


def test_atualizar_para_periodo_sobreposto_retorna_409(client):
    vet_id = criar_veterinario(client)
    criar_disponibilidade(client, vet_id, dia_semana="segunda")

    id_terca = criar_disponibilidade(
        client, vet_id, dia_semana="terca",
        hora_inicio="10:00", hora_fim="14:00"
    ).json["disponibilidade"]["id"]

    resposta = client.put(
        f"/disponibilidade/{id_terca}", json={"dia_semana": "segunda"}
    )

    assert resposta.status_code == 409


def test_atualizar_para_veterinario_inexistente_retorna_404(client):
    vet_id = criar_veterinario(client)
    id_ = criar_disponibilidade(client, vet_id).json["disponibilidade"]["id"]

    resposta = client.put(f"/disponibilidade/{id_}", json={"veterinario_id": 999})

    assert resposta.status_code == 404


def test_atualizar_id_inexistente_retorna_404(client):
    autenticar_admin(client)
    resposta = client.put("/disponibilidade/999", json={"hora_fim": "18:00"})

    assert resposta.status_code == 404


# ---------- DELETE /disponibilidade/<id> ----------

def test_excluir_disponibilidade(client):
    vet_id = criar_veterinario(client)
    id_ = criar_disponibilidade(client, vet_id).json["disponibilidade"]["id"]

    resposta = client.delete(f"/disponibilidade/{id_}")

    assert resposta.status_code == 200
    assert client.get(f"/disponibilidade/{id_}").status_code == 404


def test_excluir_id_inexistente_retorna_404(client):
    autenticar_admin(client)
    resposta = client.delete("/disponibilidade/999")

    assert resposta.status_code == 404


# ---------- GET /disponibilidade/verificar ----------
# 2026-10-26 cai numa segunda-feira.

def test_verificar_horario_disponivel(client):
    vet_id = criar_veterinario(client)
    criar_disponibilidade(client, vet_id, dia_semana="segunda")

    resposta = client.get(
        f"/disponibilidade/verificar?veterinario_id={vet_id}"
        "&data=2026-10-26&hora=09:00"
    )

    assert resposta.status_code == 200
    assert resposta.json["disponivel"] is True


def test_verificar_horario_fora_do_expediente(client):
    vet_id = criar_veterinario(client)
    criar_disponibilidade(client, vet_id, dia_semana="segunda")

    resposta = client.get(
        f"/disponibilidade/verificar?veterinario_id={vet_id}"
        "&data=2026-10-26&hora=15:00"
    )

    assert resposta.status_code == 200
    assert resposta.json["disponivel"] is False


def test_verificar_hora_final_nao_conta_como_disponivel(client):
    vet_id = criar_veterinario(client)
    criar_disponibilidade(client, vet_id, dia_semana="segunda")

    resposta = client.get(
        f"/disponibilidade/verificar?veterinario_id={vet_id}"
        "&data=2026-10-26&hora=12:00"
    )

    assert resposta.json["disponivel"] is False


def test_verificar_dia_sem_disponibilidade(client):
    vet_id = criar_veterinario(client)
    criar_disponibilidade(client, vet_id, dia_semana="segunda")

    resposta = client.get(
        f"/disponibilidade/verificar?veterinario_id={vet_id}"
        "&data=2026-10-27&hora=09:00"
    )

    assert resposta.status_code == 200
    assert resposta.json["disponivel"] is False


def test_verificar_sem_parametros_retorna_400(client):
    resposta = client.get("/disponibilidade/verificar")

    assert resposta.status_code == 400


def test_verificar_com_formato_invalido_retorna_400(client):
    resposta = client.get(
        "/disponibilidade/verificar?veterinario_id=1&data=26/10/2026&hora=09:00"
    )

    assert resposta.status_code == 400
# ---------- REGRA: DOMINGO NÃO PERMITIDO ----------

def test_criar_disponibilidade_no_domingo_retorna_400(client):
    vet_id = criar_veterinario(client)

    resposta = criar_disponibilidade(
        client,
        vet_id,
        dia_semana="domingo"
    )

    assert resposta.status_code == 400
    assert "domingo" in resposta.json["erro"].lower()


def test_verificar_disponibilidade_no_domingo_retorna_indisponivel(client):
    vet_id = criar_veterinario(client)

    resposta = client.get(
        f"/disponibilidade/verificar?veterinario_id={vet_id}"
        "&data=2026-11-08&hora=09:00"
    )

    assert resposta.status_code == 200
    assert resposta.json["disponivel"] is False


# ---------- SEGURAN?A: AUTENTICA??O ADMINISTRATIVA ----------

def test_post_sem_token_retorna_401(client):
    vet_id = criar_veterinario(client)
    cliente_anonimo = client.application.test_client()

    resposta = cliente_anonimo.post("/disponibilidade", json={
        "veterinario_id": vet_id,
        "dia_semana": "segunda",
        "hora_inicio": "08:00",
        "hora_fim": "12:00",
    })

    assert resposta.status_code == 401


def test_put_sem_token_retorna_401(client):
    vet_id = criar_veterinario(client)
    disponibilidade_id = criar_disponibilidade(
        client, vet_id
    ).json["disponibilidade"]["id"]

    cliente_anonimo = client.application.test_client()
    resposta = cliente_anonimo.put(
        f"/disponibilidade/{disponibilidade_id}",
        json={"hora_fim": "18:00"},
    )

    assert resposta.status_code == 401


def test_delete_sem_token_retorna_401(client):
    vet_id = criar_veterinario(client)
    disponibilidade_id = criar_disponibilidade(
        client, vet_id
    ).json["disponibilidade"]["id"]

    cliente_anonimo = client.application.test_client()
    resposta = cliente_anonimo.delete(
        f"/disponibilidade/{disponibilidade_id}"
    )

    assert resposta.status_code == 401


# ---------- PROTEÇÃO CONTRA CONSULTAS FUTURAS ----------

def criar_consulta_futura_teste(
    client,
    veterinario_id,
    hora="09:00",
    status="Agendada",
    duracao=30,
):
    from datetime import date, timedelta
    from models.consulta import Consulta

    resposta = client.post("/usuarios", json={
        "nome": "Tutor Protecao",
        "email": "tutor.protecao@teste.com",
        "telefone": "83999999999",
        "senha": "TutorTeste123",
    })
    assert resposta.status_code == 201, resposta.get_json()
    tutor_id = resposta.json["usuario"]["id"]

    login = client.post("/login", json={
        "email": "tutor.protecao@teste.com",
        "senha": "TutorTeste123",
    })
    assert login.status_code == 200, login.get_json()

    headers = {
        "Authorization": f"Bearer {login.json['access_token']}"
    }

    resposta_pet = client.post("/pets", json={
        "nome": "Rex Protecao",
        "especie": "Cachorro",
        "raca": "Labrador",
        "sexo": "Macho",
        "data_nascimento": "2023-01-15",
        "usuario_id": tutor_id,
    }, headers=headers)
    assert resposta_pet.status_code == 201, resposta_pet.get_json()
    pet_id = resposta_pet.json["pet"]["id"]

    dias_ate_segunda = (0 - date.today().weekday()) % 7 or 7
    data_futura = date.today() + timedelta(days=dias_ate_segunda)

    with client.application.app_context():
        consulta = Consulta(
            pet_id=pet_id,
            veterinario_id=veterinario_id,
            data=data_futura,
            hora=hora,
            duracao_minutos=duracao,
            motivo="Teste de proteção da disponibilidade",
            status=status,
        )
        db.session.add(consulta)
        db.session.commit()
        return consulta.id


def test_impedir_exclusao_com_consulta_futura(client):
    vet_id = criar_veterinario(client)
    disponibilidade = criar_disponibilidade(client, vet_id)
    disponibilidade_id = disponibilidade.json["disponibilidade"]["id"]

    criar_consulta_futura_teste(client, vet_id)

    resposta = client.delete(
        f"/disponibilidade/{disponibilidade_id}"
    )

    assert resposta.status_code == 409


def test_impedir_edicao_que_deixa_consulta_futura_sem_cobertura(client):
    vet_id = criar_veterinario(client)
    disponibilidade = criar_disponibilidade(client, vet_id)
    disponibilidade_id = disponibilidade.json["disponibilidade"]["id"]

    criar_consulta_futura_teste(client, vet_id, hora="09:00")

    resposta = client.put(
        f"/disponibilidade/{disponibilidade_id}",
        json={"hora_inicio": "10:00"},
    )

    assert resposta.status_code == 409


def test_permitir_edicao_que_mantem_consulta_futura_coberta(client):
    vet_id = criar_veterinario(client)
    disponibilidade = criar_disponibilidade(client, vet_id)
    disponibilidade_id = disponibilidade.json["disponibilidade"]["id"]

    criar_consulta_futura_teste(client, vet_id, hora="09:00")

    resposta = client.put(
        f"/disponibilidade/{disponibilidade_id}",
        json={"hora_fim": "13:00"},
    )

    assert resposta.status_code == 200


def test_permitir_exclusao_com_consulta_cancelada(client):
    vet_id = criar_veterinario(client)
    disponibilidade = criar_disponibilidade(client, vet_id)
    disponibilidade_id = disponibilidade.json["disponibilidade"]["id"]

    criar_consulta_futura_teste(
        client,
        vet_id,
        status="Cancelada",
    )

    resposta = client.delete(
        f"/disponibilidade/{disponibilidade_id}"
    )

    assert resposta.status_code == 200
