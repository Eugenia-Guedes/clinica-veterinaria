"""
Migração 004: permite vários períodos de disponibilidade no mesmo dia.

Remove do banco a restrição UNIQUE (veterinario_id, dia_semana) da tabela
disponibilidades. A regra de negócio permite, por exemplo, 08:00–12:00 e
13:00–17:00 na mesma segunda-feira; o que continua proibido é a
sobreposição de horários, validada pela API.

A migração é idempotente: se a restrição já não existir, nada é alterado.

Uso:
    python migrations/004_permitir_multiplos_periodos.py
    python migrations/004_permitir_multiplos_periodos.py --banco caminho/do/banco.db
"""

import argparse
import sqlite3
from datetime import datetime
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent
BANCO_PADRAO = BASE_DIR / "instance" / "clinica.db"

TABELA = "disponibilidades"
TABELA_TEMPORARIA = "disponibilidades_nova"

COLUNAS_ESPERADAS = {
    "id",
    "veterinario_id",
    "dia_semana",
    "hora_inicio",
    "hora_fim",
}

COLUNAS_DA_RESTRICAO = ["veterinario_id", "dia_semana"]


def obter_colunas(conexao):
    return {
        coluna[1]
        for coluna in conexao.execute(f"PRAGMA table_info({TABELA})")
    }


def possui_restricao_unica(conexao):
    """
    Verifica se existe um índice único exatamente sobre
    (veterinario_id, dia_semana). No SQLite, toda restrição UNIQUE
    é implementada internamente como um índice único.
    """
    for indice in conexao.execute(f"PRAGMA index_list({TABELA})"):
        nome_indice = indice[1]
        unico = indice[2]

        if not unico:
            continue

        colunas = [
            coluna[2]
            for coluna in conexao.execute(f"PRAGMA index_info('{nome_indice}')")
        ]

        if colunas == COLUNAS_DA_RESTRICAO:
            return True

    return False


def verificar_integridade(conexao):
    resultado = conexao.execute("PRAGMA integrity_check").fetchone()
    return resultado[0] == "ok"


def criar_backup(banco):
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")

    backup = banco.with_name(
        f"{banco.stem}_backup_antes_multiplos_periodos_{timestamp}{banco.suffix}"
    )

    origem = sqlite3.connect(banco)
    destino = sqlite3.connect(backup)

    try:
        origem.backup(destino)
    finally:
        destino.close()
        origem.close()

    return backup


def migrar(caminho_banco):
    banco = caminho_banco.resolve()

    if not banco.is_file():
        raise FileNotFoundError(f"Banco de dados não encontrado: {banco}")

    # Primeira etapa: verificar estrutura e integridade.
    conexao = sqlite3.connect(banco)

    try:
        if not verificar_integridade(conexao):
            raise RuntimeError("O banco apresenta problemas de integridade.")

        colunas = obter_colunas(conexao)

        if not colunas:
            raise RuntimeError(f"Tabela {TABELA} não encontrada.")

        if colunas != COLUNAS_ESPERADAS:
            raise RuntimeError(
                f"Estrutura inesperada na tabela {TABELA}: {colunas}"
            )

        if not possui_restricao_unica(conexao):
            print(
                "O banco já permite vários períodos no mesmo dia. "
                "Nenhuma alteração foi realizada."
            )
            return

        if conexao.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?",
            (TABELA_TEMPORARIA,),
        ).fetchone():
            raise RuntimeError(
                f"A tabela temporária {TABELA_TEMPORARIA} já existe. "
                "Migração cancelada."
            )

        # Índices ou gatilhos criados manualmente seriam perdidos na recriação.
        objetos_adicionais = conexao.execute(
            """
            SELECT type, name
            FROM sqlite_master
            WHERE tbl_name = ?
            AND type IN ('index', 'trigger')
            AND sql IS NOT NULL
            """,
            (TABELA,),
        ).fetchall()

        if objetos_adicionais:
            raise RuntimeError(
                "Foram encontrados índices ou gatilhos adicionais. "
                "Migração cancelada para preservar a estrutura: "
                f"{objetos_adicionais}"
            )

        erros = conexao.execute("PRAGMA foreign_key_check").fetchall()

        if erros:
            raise RuntimeError(
                f"O banco já apresenta problemas de relacionamento: {erros}"
            )

        quantidade_original = conexao.execute(
            f"SELECT COUNT(*) FROM {TABELA}"
        ).fetchone()[0]

    finally:
        conexao.close()

    # Segunda etapa: criar e validar o backup automático.
    backup = criar_backup(banco)
    backup_conexao = sqlite3.connect(backup)

    try:
        if not verificar_integridade(backup_conexao):
            raise RuntimeError("O backup apresentou problemas de integridade.")

        quantidade_backup = backup_conexao.execute(
            f"SELECT COUNT(*) FROM {TABELA}"
        ).fetchone()[0]

        if quantidade_backup != quantidade_original:
            raise RuntimeError(
                "A quantidade de registros do backup não corresponde à original."
            )

    finally:
        backup_conexao.close()

    print(f"Backup criado com sucesso: {backup}")

    # Terceira etapa: recriar a tabela sem a restrição, dentro de uma transação.
    conexao = sqlite3.connect(banco)

    try:
        # Deve ser executado antes de iniciar a transação.
        conexao.execute("PRAGMA foreign_keys = OFF")

        if conexao.execute("PRAGMA foreign_keys").fetchone()[0] != 0:
            raise RuntimeError("Não foi possível desativar as chaves estrangeiras.")

        conexao.execute("BEGIN IMMEDIATE")

        # Confere novamente o estado antes da alteração.
        if not possui_restricao_unica(conexao):
            raise RuntimeError("A estrutura do banco mudou. Migração cancelada.")

        conexao.execute(f"""
            CREATE TABLE {TABELA_TEMPORARIA} (
                id INTEGER NOT NULL,
                veterinario_id INTEGER NOT NULL,
                dia_semana VARCHAR(20) NOT NULL,
                hora_inicio VARCHAR(5) NOT NULL,
                hora_fim VARCHAR(5) NOT NULL,
                PRIMARY KEY (id),
                FOREIGN KEY (veterinario_id)
                    REFERENCES veterinarios (id)
            )
        """)

        conexao.execute(f"""
            INSERT INTO {TABELA_TEMPORARIA} (
                id, veterinario_id, dia_semana, hora_inicio, hora_fim
            )
            SELECT id, veterinario_id, dia_semana, hora_inicio, hora_fim
            FROM {TABELA}
        """)

        quantidade_nova = conexao.execute(
            f"SELECT COUNT(*) FROM {TABELA_TEMPORARIA}"
        ).fetchone()[0]

        if quantidade_original != quantidade_nova:
            raise RuntimeError("A quantidade de disponibilidades não foi preservada.")

        conexao.execute(f"DROP TABLE {TABELA}")
        conexao.execute(f"ALTER TABLE {TABELA_TEMPORARIA} RENAME TO {TABELA}")

        # Verifica se os relacionamentos continuam válidos.
        erros = conexao.execute("PRAGMA foreign_key_check").fetchall()

        if erros:
            raise RuntimeError(f"Problemas de relacionamento encontrados: {erros}")

        if possui_restricao_unica(conexao):
            raise RuntimeError("A restrição não foi removida. Migração cancelada.")

        if not verificar_integridade(conexao):
            raise RuntimeError("Falha na verificação de integridade após a migração.")

        conexao.commit()

        print("\nMIGRAÇÃO CONCLUÍDA COM SUCESSO!")
        print("Disponibilidades preservadas:", quantidade_nova)
        print("Restrição de um período por dia removida.")

    except Exception:
        if conexao.in_transaction:
            conexao.rollback()

        raise

    finally:
        conexao.execute("PRAGMA foreign_keys = ON")
        conexao.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Migração para permitir vários períodos de disponibilidade no mesmo dia."
    )

    parser.add_argument(
        "--banco",
        type=Path,
        default=BANCO_PADRAO,
        help="Caminho do banco SQLite. Por padrão: instance/clinica.db",
    )

    argumentos = parser.parse_args()

    migrar(argumentos.banco)
