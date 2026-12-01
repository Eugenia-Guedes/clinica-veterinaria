import { useCallback, useState } from 'react';

export type TipoAviso = 'success' | 'error';

export interface Aviso {
  tipo: TipoAviso;
  texto: string;
}

/**
 * Controla as mensagens de retorno (sucesso ou erro) exibidas após as operações.
 * O texto é mantido ao fechar para não sumir durante a animação de saída.
 */
export function useAviso() {
  const [aviso, setAviso] = useState<Aviso>({ tipo: 'success', texto: '' });
  const [avisoAberto, setAvisoAberto] = useState(false);

  const mostrarAviso = useCallback((tipo: TipoAviso, texto: string) => {
    setAviso({ tipo, texto });
    setAvisoAberto(true);
  }, []);

  const fecharAviso = useCallback(() => {
    setAvisoAberto(false);
  }, []);

  return { aviso, avisoAberto, mostrarAviso, fecharAviso };
}
