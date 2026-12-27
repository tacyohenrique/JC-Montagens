'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  apagarRascunho, descrever, escolherData, escolherMovel, escolherServico, etapaQueFalta, guardarRascunho,
  lerRascunho, paraEnviar, type Rascunho,
} from '@/lib/rascunho'
import { Concluido } from './Concluido'
import { EtapaConfirmacao } from './EtapaConfirmacao'
import { EtapaDados } from './EtapaDados'
import { EtapaData } from './EtapaData'
import { EtapaDetalhe } from './EtapaDetalhe'
import { EtapaHorario } from './EtapaHorario'
import { EtapaServico } from './EtapaServico'
import { ID_TITULO } from './partes'

const semMudancas = () => () => {}

/** O rascunho fica no navegador, então o formulário só aparece depois que a página carrega nele. */
export function Agendamento() {
  const noNavegador = useSyncExternalStore(semMudancas, () => true, () => false)
  return noNavegador ? <Formulario /> : <p role="status" className="text-center py-24">Carregando...</p>
}

function Formulario() {
  const [inicial] = useState(lerRascunho)
  const [rascunho, setRascunho] = useState(inicial.rascunho)
  const [etapa, setEtapa] = useState(inicial.etapa)
  const [numero, setNumero] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const etapaAnterior = useRef(etapa)

  // Leva a leitura para o começo da nova etapa; sem isso a pessoa pode cair no rodapé
  const tela = numero ? 7 : etapa
  useEffect(() => {
    if (etapaAnterior.current === tela) return
    etapaAnterior.current = tela
    window.scrollTo({ top: 0, behavior: 'instant' })
    document.getElementById(ID_TITULO)?.focus({ preventScroll: true })
  }, [tela])

  const mudar = (novo: Rascunho, proxima = etapa) => {
    setRascunho(novo)
    setEtapa(proxima)
    setErro('')
    guardarRascunho(novo, proxima)
  }
  const avancar = (novo: Rascunho) => mudar(novo, etapaQueFalta(novo))
  const irPara = (proxima: number) => mudar(rascunho, proxima)

  const confirmar = async () => {
    setEnviando(true)
    setErro('')
    try {
      const res = await fetch('/api/agendamentos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paraEnviar(rascunho)),
      })
      const resposta = await res.json().catch(() => null)
      if (res.ok && resposta) {
        apagarRascunho()
        setNumero(resposta.numeroAgendamento)
      } else {
        setErro((res.status < 500 && resposta?.error) || 'Não foi possível confirmar agora. Tente de novo.')
      }
    } catch {
      setErro('Sem conexão. Confira a internet e tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  const cartao = 'bg-white dark:bg-gray-900 p-5 sm:p-8 rounded-xl shadow-lg'
  if (numero) return <div className={cartao}><Concluido numero={numero} rascunho={rascunho} /></div>

  return (
    <>
      <div className="mb-8">
        <div aria-hidden="true" className="flex mb-4">
          {[1, 2, 3, 4, 5, 6].map((passo) => (
            <div key={passo} className={`flex-1 h-1 mx-1 rounded-full ${passo <= etapa ? 'bg-amarelo' : 'bg-gray-300 dark:bg-gray-700'}`} />
          ))}
        </div>
        <p role="status" className="text-center text-sm text-gray-600 dark:text-gray-400">Etapa {etapa} de 6</p>
      </div>

      {etapa > 1 && (
        <button
          type="button"
          onClick={() => irPara(etapa - 1)}
          disabled={enviando}
          className="mb-2 min-h-11 pr-4 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:underline disabled:opacity-50"
        >
          ← Voltar
        </button>
      )}

      <div className={cartao}>
        {etapa === 1 && (
          <EtapaServico escolhido={rascunho.tipoServico} aoEscolher={(id) => avancar(escolherServico(rascunho, id))} />
        )}
        {etapa === 2 && (
          <EtapaDetalhe
            rascunho={rascunho}
            aoEscolherMovel={(movel) => avancar(escolherMovel(rascunho, movel))}
            aoDescrever={(texto) => mudar(descrever(rascunho, texto))}
            aoAvancar={() => avancar(rascunho)}
          />
        )}
        {etapa === 3 && (
          <EtapaData escolhida={rascunho.dataServico} aoEscolher={(data) => avancar(escolherData(rascunho, data))} />
        )}
        {etapa === 4 && (
          <EtapaHorario
            rascunho={rascunho}
            aoEscolher={(horaInicio) => avancar({ ...rascunho, horaInicio })}
            trocarData={() => irPara(3)}
          />
        )}
        {etapa === 5 && (
          <EtapaDados
            cliente={rascunho.cliente}
            aoMudar={(cliente) => mudar({ ...rascunho, cliente })}
            aoAvancar={(cliente) => avancar({ ...rascunho, cliente })}
          />
        )}
        {etapa === 6 && (
          <EtapaConfirmacao rascunho={rascunho} enviando={enviando} erro={erro} alterar={irPara} confirmar={confirmar} />
        )}
      </div>
    </>
  )
}
