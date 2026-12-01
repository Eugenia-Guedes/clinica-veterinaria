from datetime import date, timedelta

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


def criar_veterinario(
    client,
    nome="Dra. Laura",
    especialidade="Clínica geral"
):
    """Cadastra um veterinário válido e devolve o id dele."""
    resposta = client.post("/veterinarios", json={
        "nome": nome,
        "especialidade": especialidade,
    })
    assert resposta.status_code == 201
    return resposta.json["veterinario"]["id"]


def criar_disponibilidade(client, veterinario_id, **campos):
    """Cadastra uma disponibilidade com dados padrão. Qualquer campo pode ser trocado."""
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


def test_criar_multiplos_periodos_no_mesmo_dia(client):
    vet_id = criar_veterinario(client)
    primeiro = criar_disponibilidade(client, vet_id)

    segundo = criar_disponibilidade(
        client, vet_id, hora_inicio="13:00", hora_fim="17:00"
    )

    assert primeiro.status_code == 201
    assert segundo.status_code == 201


def test_criar_periodos_adjacentes_no_mesmo_dia(client):
    vet_id = criar_veterinario(client)
    criar_disponibilidade(client, vet_id)

    resposta = criar_disponibilidade(
        client, vet_id, hora_inicio="12:00", hora_fim="16:00"
    )

    assert resposta.status_code == 201


def test_criar_periodos_sobrepostos_retorna_409(client):
    vet_id = criar_veterinario(client)
    criar_disponibilidade(client, vet_id)

    resposta = criar_disponibilidade(
        client, vet_id, hora_inicio="11:00", hora_fim="14:00"
    )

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


def test_atualizar_para_dia_ja_ocupado_retorna_409(client):
    vet_id = criar_veterinario(client)
    criar_disponibilidade(client, vet_id, dia_semana="segunda")

    id_terca = criar_disponibilidade(
        client, vet_id, dia_semana="terca"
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


# ---------- ORDENAÇÃO ----------

def test_listar_ordena_pelos_dias_da_semana(client):
    vet_id = criar_veterinario(client)
    criar_disponibilidade(client, vet_id, dia_semana="sabado")
    criar_disponibilidade(client, vet_id, dia_semana="quarta")
    criar_disponibilidade(client, vet_id, dia_semana="segunda")

    resposta = client.get(f"/disponibilidade?veterinario_id={vet_id}")

    dias = [item["dia_semana"] for item in resposta.json]
    assert dias == ["segunda", "quarta", "sabado"]


# ---------- VERIFICAR: VETERINÁRIO INEXISTENTE ----------

def test_verificar_veterinario_inexistente_retorna_404(client):
    resposta = client.get(
        "/disponibilidade/verificar?veterinario_id=999"
        "&data=2026-11-23&hora=09:00"
    )

    assert resposta.status_code == 404


# ---------- PROTEÇÃO DAS CONSULTAS AGENDADAS ----------

def proxima_segunda():
    """Primeira segunda-feira depois de hoje (sempre uma data futura)."""
    hoje = date.today()
    return hoje + timedelta(days=7 - hoje.weekday())


def segunda_passada():
    """Uma segunda-feira já passada."""
    hoje = date.today()
    return hoje - timedelta(days=hoje.weekday() + 7)


def criar_pet(client):
    """Cadastra um tutor e um pet e devolve o id do pet."""
    tutor = client.post("/usuarios", json={
        "nome": "Tutor Teste",
        "email": "tutor.disponibilidade@teste.com",
        "telefone": "83999999999",
        "senha": "senhaSegura123",
    })
    assert tutor.status_code == 201

    pet = client.post("/pets", json={
        "nome": "Rex",
        "especie": "Cachorro",
        "raca": "Labrador",
        "sexo": "Macho",
        "data_nascimento": "2023-01-15",
        "usuario_id": tutor.json["usuario"]["id"],
    })
    assert pet.status_code == 201
    return pet.json["pet"]["id"]


def criar_consulta(client, vet_id, data_consulta, hora="09:00"):
    """Agenda uma consulta de 30 minutos e devolve o id dela."""
    resposta = client.post("/consultas", json={
        "pet_id": criar_pet(client),
        "veterinario_id": vet_id,
        "data": data_consulta.isoformat(),
        "hora": hora,
        "motivo": "Consulta de rotina",
    })
    assert resposta.status_code == 201, resposta.json
    return resposta.json["consulta"]["id"]


def test_excluir_com_consulta_agendada_retorna_409(client):
    vet_id = criar_veterinario(client)
    id_ = criar_disponibilidade(client, vet_id).json["disponibilidade"]["id"]
    criar_consulta(client, vet_id, proxima_segunda())

    resposta = client.delete(f"/disponibilidade/{id_}")

    assert resposta.status_code == 409
    assert "consultas agendadas" in resposta.json["erro"]
    assert client.get(f"/disponibilidade/{id_}").status_code == 200


def test_excluir_com_consulta_cancelada_e_permitido(client):
    vet_id = criar_veterinario(client)
    id_ = criar_disponibilidade(client, vet_id).json["disponibilidade"]["id"]
    consulta_id = criar_consulta(client, vet_id, proxima_segunda())
    assert client.put(f"/consultas/{consulta_id}/cancelar").status_code == 200

    resposta = client.delete(f"/disponibilidade/{id_}")

    assert resposta.status_code == 200


def test_excluir_com_consulta_ja_realizada_no_passado_e_permitido(client):
    vet_id = criar_veterinario(client)
    id_ = criar_disponibilidade(client, vet_id).json["disponibilidade"]["id"]
    criar_consulta(client, vet_id, segunda_passada())

    resposta = client.delete(f"/disponibilidade/{id_}")

    assert resposta.status_code == 200


def test_excluir_periodo_sem_consultas_dele_e_permitido(client):
    vet_id = criar_veterinario(client)
    manha = criar_disponibilidade(client, vet_id).json["disponibilidade"]["id"]
    criar_disponibilidade(client, vet_id, hora_inicio="13:00", hora_fim="17:00")

    # A consulta é à tarde e não depende do período da manhã.
    criar_consulta(client, vet_id, proxima_segunda(), hora="14:00")

    resposta = client.delete(f"/disponibilidade/{manha}")

    assert resposta.status_code == 200


def test_reduzir_periodo_deixando_consulta_de_fora_retorna_409(client):
    vet_id = criar_veterinario(client)
    id_ = criar_disponibilidade(client, vet_id).json["disponibilidade"]["id"]
    criar_consulta(client, vet_id, proxima_segunda(), hora="11:00")

    resposta = client.put(f"/disponibilidade/{id_}", json={"hora_fim": "10:00"})

    assert resposta.status_code == 409
    assert client.get(f"/disponibilidade/{id_}").json["hora_fim"] == "12:00"


def test_mudar_dia_com_consulta_agendada_retorna_409(client):
    vet_id = criar_veterinario(client)
    id_ = criar_disponibilidade(client, vet_id).json["disponibilidade"]["id"]
    criar_consulta(client, vet_id, proxima_segunda())

    resposta = client.put(f"/disponibilidade/{id_}", json={"dia_semana": "terca"})

    assert resposta.status_code == 409


def test_alterar_mantendo_consulta_coberta_e_permitido(client):
    vet_id = criar_veterinario(client)
    id_ = criar_disponibilidade(client, vet_id).json["disponibilidade"]["id"]
    criar_consulta(client, vet_id, proxima_segunda(), hora="09:00")

    resposta = client.put(f"/disponibilidade/{id_}", json={"hora_fim": "10:00"})

    assert resposta.status_code == 200
    assert resposta.json["disponibilidade"]["hora_fim"] == "10:00"
