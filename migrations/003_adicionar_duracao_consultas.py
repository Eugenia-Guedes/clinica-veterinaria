import sqlite3
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent
BANCO = BASE_DIR / "instance" / "clinica.db"


def migrar():
    if not BANCO.exists():
        raise FileNotFoundError(f"Database not found: {BANCO}")

    conexao = sqlite3.connect(BANCO)

    try:
        tabela = conexao.execute("""
            SELECT name
            FROM sqlite_master
            WHERE type = 'table'
              AND name = 'consultas'
        """).fetchone()

        if not tabela:
            raise RuntimeError("Table consultas not found. Migration cancelled.")

        colunas = conexao.execute(
            "PRAGMA table_info(consultas)"
        ).fetchall()

        if any(coluna[1] == "duracao_minutos" for coluna in colunas):
            print("Column duracao_minutos already exists.")
            print("No changes were made.")
            return

        conexao.execute("BEGIN IMMEDIATE")

        conexao.execute("""
            ALTER TABLE consultas
            ADD COLUMN duracao_minutos INTEGER NOT NULL DEFAULT 30
        """)

        colunas_atualizadas = conexao.execute(
            "PRAGMA table_info(consultas)"
        ).fetchall()

        coluna = next(
            (
                item
                for item in colunas_atualizadas
                if item[1] == "duracao_minutos"
            ),
            None,
        )

        if coluna is None:
            raise RuntimeError("Column was not created.")

        if coluna[3] != 1 or coluna[4] != "30":
            raise RuntimeError(
                "Column definition does not match expected constraints."
            )

        integridade = conexao.execute(
            "PRAGMA integrity_check"
        ).fetchone()[0]

        if integridade != "ok":
            raise RuntimeError(
                f"Database integrity check failed: {integridade}"
            )

        conexao.commit()

        print("Migration 003 completed successfully.")
        print("Column: duracao_minutos")
        print("Type: INTEGER")
        print("NOT NULL: True")
        print("Default: 30")
        print("Database integrity: ok")

    except Exception:
        conexao.rollback()
        raise

    finally:
        conexao.close()


if __name__ == "__main__":
    migrar()
