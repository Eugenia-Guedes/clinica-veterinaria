import { Alert } from '@mui/material';

import { diaSemanaDaData } from '../../types/consulta';
import { rotuloDia, type Disponibilidade } from '../../types/disponibilidade';

interface DisponibilidadeHintProps {
  veterinarioId: number | null;
  data: string;
  disponibilidades: Disponibilidade[];
}

/**
 * Exibe os horários de expediente do veterinário para o dia da data selecionada,
 * ou avisa caso a data caia em um domingo ou não haja disponibilidade cadastrada.
 */
export default function DisponibilidadeHint({
  veterinarioId,
  data,
  disponibilidades,
}: DisponibilidadeHintProps) {
  if (!veterinarioId || !data) {
    return null;
  }

  const dia = diaSemanaDaData(data);
  if (!dia) {
    return null;
  }

  if (dia === 'domingo') {
    return (
      <Alert severity="warning">
        Não são permitidas consultas aos domingos.
      </Alert>
    );
  }

  const periodos = disponibilidades
    .filter(
      (periodo) =>
        periodo.veterinario_id === veterinarioId && periodo.dia_semana === dia,
    )
    .sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio));

  if (periodos.length === 0) {
    return (
      <Alert severity="info">
        Este veterinário não possui expediente cadastrado para {rotuloDia(dia)}.
      </Alert>
    );
  }

  const resumo = periodos
    .map((periodo) => `${periodo.hora_inicio} às ${periodo.hora_fim}`)
    .join(', ');

  return (
    <Alert severity="info">
      Expediente em {rotuloDia(dia)}: {resumo}.
    </Alert>
  );
}
