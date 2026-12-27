import { useCallback, useEffect, useState } from 'react'

type Resposta<T> = { chave: string; dados?: T; erro?: string }

/** Busca dados da API e separa "carregando", "não deu para carregar" e "carregou". */
export function useBusca<T>(url: string) {
  const [tentativa, setTentativa] = useState(0)
  const [resposta, setResposta] = useState<Resposta<T> | null>(null)
  const chave = `${tentativa} ${url}`

  useEffect(() => {
    const controle = new AbortController()
    const buscar = async () => {
      try {
        const res = await fetch(url, { signal: controle.signal })
        const corpo = await res.json().catch(() => null)
        // Um 400 traz o motivo escrito para a pessoa; o resto é falha nossa ou da conexão
        if (!res.ok || !corpo) {
          setResposta({ chave, erro: (res.status === 400 && corpo?.error) || 'Não conseguimos carregar agora.' })
        } else setResposta({ chave, dados: corpo })
      } catch {
        if (!controle.signal.aborted) setResposta({ chave, erro: 'Não conseguimos carregar agora.' })
      }
    }
    buscar()
    return () => controle.abort()
  }, [url, chave])

  const atual = resposta?.chave === chave ? resposta : null
  const tentarDeNovo = useCallback(() => setTentativa((t) => t + 1), [])
  return { carregando: !atual, dados: atual?.dados, erro: atual?.erro, tentarDeNovo }
}
