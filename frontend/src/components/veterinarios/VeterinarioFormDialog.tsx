import { useState, type FormEvent } from 'react';

import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material';

import {
  LIMITE_ESPECIALIDADE,
  LIMITE_NOME,
  type Veterinario,
  type VeterinarioPayload,
} from '../../types/veterinario';
import { obterMensagemErro } from '../../utils/erroApi';

interface VeterinarioFormDialogProps {
  aberto: boolean;
  /** null = cadastro; um veterinário = edição. */
  veterinario: Veterinario | null;
  onFechar: () => void;
  /** Envia os dados à API. Deve lançar erro quando a API recusar. */
  onSalvar: (dados: VeterinarioPayload) => Promise<void>;
}

interface ErrosCampos {
  nome?: string;
  especialidade?: string;
}

/** Aplica no frontend as mesmas regras de campo do backend. */
function validarCampo(
  valor: string,
  descricao: string,
  limite: number,
): string | undefined {
  const texto = valor.trim();

  if (!texto) {
    return `Informe ${descricao}.`;
  }

  if (texto.length > limite) {
    return `Use no máximo ${limite} caracteres.`;
  }

  return undefined;
}

export default function VeterinarioFormDialog({
  aberto,
  veterinario,
  onFechar,
  onSalvar,
}: VeterinarioFormDialogProps) {
  const emEdicao = veterinario !== null;

  const [nome, setNome] = useState(veterinario?.nome ?? '');
  const [especialidade, setEspecialidade] = useState(
    veterinario?.especialidade ?? '',
  );
  const [erros, setErros] = useState<ErrosCampos>({});
  const [erroApi, setErroApi] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function handleSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    // Evita envio duplicado.
    if (salvando) {
      return;
    }

    const novosErros: ErrosCampos = {
      nome: validarCampo(nome, 'o nome', LIMITE_NOME),
      especialidade: validarCampo(
        especialidade,
        'a especialidade',
        LIMITE_ESPECIALIDADE,
      ),
    };

    setErros(novosErros);

    if (novosErros.nome || novosErros.especialidade) {
      return;
    }

    setSalvando(true);
    setErroApi(null);

    try {
      await onSalvar({
        nome: nome.trim(),
        especialidade: especialidade.trim(),
      });
    } catch (erro) {
      // Os dados digitados são preservados para nova tentativa.
      setErroApi(
        obterMensagemErro(
          erro,
          emEdicao
            ? 'Não foi possível atualizar o veterinário.'
            : 'Não foi possível cadastrar o veterinário.',
        ),
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog
      open={aberto}
      onClose={salvando ? undefined : onFechar}
      maxWidth="sm"
      fullWidth
    >
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>
          {emEdicao ? 'Editar veterinário' : 'Cadastrar veterinário'}
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            {erroApi && <Alert severity="error">{erroApi}</Alert>}

            <TextField
              label="Nome"
              value={nome}
              onChange={(evento) => setNome(evento.target.value)}
              required
              autoFocus
              disabled={salvando}
              error={Boolean(erros.nome)}
              helperText={erros.nome ?? `${nome.length}/${LIMITE_NOME} caracteres`}
              slotProps={{ htmlInput: { maxLength: LIMITE_NOME } }}
            />

            <TextField
              label="Especialidade"
              value={especialidade}
              onChange={(evento) => setEspecialidade(evento.target.value)}
              required
              disabled={salvando}
              error={Boolean(erros.especialidade)}
              helperText={
                erros.especialidade ??
                `${especialidade.length}/${LIMITE_ESPECIALIDADE} caracteres`
              }
              slotProps={{ htmlInput: { maxLength: LIMITE_ESPECIALIDADE } }}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onFechar} disabled={salvando}>
            Cancelar
          </Button>

          <Button
            type="submit"
            variant="contained"
            disabled={salvando}
            startIcon={
              salvando ? <CircularProgress size={18} color="inherit" /> : undefined
            }
          >
            {emEdicao ? 'Salvar alterações' : 'Cadastrar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
