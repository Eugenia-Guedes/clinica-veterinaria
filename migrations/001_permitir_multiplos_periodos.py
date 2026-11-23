
import sqlite3
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent
BANCO = BASE_DIR / "instance" / "clinica.db"


def migrar():
    if not BANCO.exists():
        raise FileNotFoundError(
            f"Banco de dados não encontrado: {BANCO}"
        )

    conexao = sqlite3.connect(BANCO)

    try:
        # Ativa a verificação de chaves estrangeiras.
        conexao.execute("PRAGMA foreign_keys = ON")

        # Verifica se a tabela original existe.
        estrutura = conexao.execute("""
            SELECT sql
            FROM sqlite_master
            WHERE type = 'table'
            AND name = 'disponibilidades'
        """).fetchone()

        if not estrutura:
            raise RuntimeError(
                "Tabela disponibilidades não encontrada."
            )

        # Confirma que a restrição antiga ainda existe.
        if "uq_disponibilidade_veterinario_dia" not in estrutura[0]:
            raise RuntimeError(
                "Restrição UNIQUE antiga não encontrada. "
                "Migração cancelada."
            )

        # Impede conflito com uma tabela temporária.
        tabela_nova = conexao.execute("""
            SELECT name
            FROM sqlite_master
            WHERE type = 'table'
            AND name = 'disponibilidades_nova'
        """).fetchone()

        if tabela_nova:
            raise RuntimeError(
                "Tabela disponibilidades_nova já existe. "
                "Migração cancelada."
            )

        # Verifica se existem tabelas dependentes.
        dependencias = []

        tabelas = conexao.execute("""
            SELECT name, sql
            FROM sqlite_master
            WHERE type = 'table'
            AND sql IS NOT NULL
        """).fetchall()

        for nome, sql in tabelas:
            if nome != "disponibilidades" and (
                "REFERENCES disponibilidades" in sql.upper()
            ):
                dependencias.append(nome)

        if dependencias:
            raise RuntimeError(
                "Existem tabelas que referenciam disponibilidades: "
                f"{dependencias}. Migração cancelada."
            )

        # Registra a quantidade original de registros.
        quantidade_original = conexao.execute(
            "SELECT COUNT(*) FROM disponibilidades"
        ).fetchone()[0]

        # Inicia a transação.
        conexao.execute("BEGIN")

        # Cria a nova tabela sem a restrição UNIQUE.
        conexao.execute("""
            CREATE TABLE disponibilidades_nova (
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

        # Copia os registros da tabela original.
        conexao.execute("""
            INSERT INTO disponibilidades_nova (
                id,
                veterinario_id,
                dia_semana,
                hora_inicio,
                hora_fim
            )
            SELECT
                id,
                veterinario_id,
                dia_semana,
                hora_inicio,
                hora_fim
            FROM disponibilidades
        """)

        # Confere se todos os registros foram copiados.
        quantidade_nova = conexao.execute(
            "SELECT COUNT(*) FROM disponibilidades_nova"
        ).fetchone()[0]

        if quantidade_original != quantidade_nova:
            raise RuntimeError(
                "A quantidade de registros não foi preservada."
            )

        # Substitui a tabela antiga pela nova.
        conexao.execute("DROP TABLE disponibilidades")

        conexao.execute("""
            ALTER TABLE disponibilidades_nova
            RENAME TO disponibilidades
        """)

        # Confere a integridade das chaves estrangeiras.
        erros_fk = conexao.execute(
            "PRAGMA foreign_key_check"
        ).fetchall()

        if erros_fk:
            raise RuntimeError(
                f"Falha na integridade referencial: {erros_fk}"
            )

        # Confere a integridade estrutural do banco.
        integridade = conexao.execute(
            "PRAGMA integrity_check"
        ).fetchone()[0]

        if integridade != "ok":
            raise RuntimeError(
                f"Falha na integridade do banco: {integridade}"
            )

        # Confirma definitivamente a migração.
        conexao.commit()

        print("Migração concluída com sucesso!")
        print("Banco:", BANCO)
        print("Registros preservados:", quantidade_nova)
        print("Restrição UNIQUE removida.")
        print("Chave estrangeira preservada.")
        print("Integridade do banco:", integridade)

    except Exception:
        conexao.rollback()
        raise

    finally:
        conexao.close()


if __name__ == "__main__":
    migrar()
