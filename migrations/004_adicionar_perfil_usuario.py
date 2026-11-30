import sqlite3
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent
BANCO = BASE_DIR / "instance" / "clinica.db"


def migrar():
    if not BANCO.exists():
        raise FileNotFoundError(f"Banco de dados não encontrado: {BANCO}")

    conexao = sqlite3.connect(BANCO)

    try:
        tabelas = conexao.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table'"
        ).fetchall()

        if ("usuarios",) not in tabelas:
            raise RuntimeError("Tabela 'usuarios' não encontrada.")

        colunas = conexao.execute(
            "PRAGMA table_info(usuarios)"
        ).fetchall()

        nomes_colunas = [coluna[1] for coluna in colunas]

        if "perfil" in nomes_colunas:
            print("Migração já aplicada. Nenhuma alteração necessária.")
            return

        quantidade_usuarios_antes = conexao.execute(
            "SELECT COUNT(*) FROM usuarios"
        ).fetchone()[0]

        conexao.execute("BEGIN IMMEDIATE")

        conexao.execute("""
            ALTER TABLE usuarios
            ADD COLUMN perfil VARCHAR(20) NOT NULL DEFAULT 'tutor'
        """)

        colunas_atualizadas = conexao.execute(
            "PRAGMA table_info(usuarios)"
        ).fetchall()

        perfil = next(
            (coluna for coluna in colunas_atualizadas if coluna[1] == "perfil"),
            None,
        )

        if perfil is None:
            raise RuntimeError("Falha ao verificar a coluna 'perfil'.")

        quantidade_usuarios_depois = conexao.execute(
            "SELECT COUNT(*) FROM usuarios"
        ).fetchone()[0]

        perfis = conexao.execute(
            "SELECT perfil, COUNT(*) FROM usuarios GROUP BY perfil"
        ).fetchall()

        integridade = conexao.execute(
            "PRAGMA integrity_check"
        ).fetchone()[0]

        if quantidade_usuarios_antes != quantidade_usuarios_depois:
            raise RuntimeError("A quantidade de usuários foi alterada.")

        if integridade != "ok":
            raise RuntimeError(f"Falha na integridade do banco: {integridade}")

        conexao.commit()

        print("Migração 004 aplicada com sucesso!")
        print(f"Usuários preservados: {quantidade_usuarios_depois}")
        print(f"Perfis encontrados: {perfis}")
        print(f"Integridade do banco: {integridade}")

    except Exception:
        conexao.rollback()
        raise

    finally:
        conexao.close()


if __name__ == "__main__":
    migrar()
