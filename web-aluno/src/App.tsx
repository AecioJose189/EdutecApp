import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { RotaProtegida } from './sessao/RotaProtegida'
import { SessaoProvider } from './sessao/SessaoProvider'
import { Convite } from './telas/Convite'
import { Entrar } from './telas/Entrar'
import { MinhasTurmas } from './telas/MinhasTurmas'
import { NaoEncontrada } from './telas/NaoEncontrada'
import { Privacidade } from './telas/Privacidade'
import { Atividade } from './telas/atividade/Atividade'
import { MinhasAtividades } from './telas/atividades/MinhasAtividades'
import { RevisaoTentativa } from './telas/atividades/RevisaoTentativa'
import { MeuGrafo } from './telas/grafo/MeuGrafo'
import { Revisar } from './telas/revisar/Revisar'

export function App() {
  return (
    <SessaoProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/entrar" element={<Entrar />} />
          <Route path="/privacidade" element={<Privacidade />} />
          <Route element={<RotaProtegida />}>
            <Route path="/" element={<MinhasTurmas />} />
            <Route path="/convite/:codigo" element={<Convite />} />
            <Route path="/s/:token" element={<Atividade />} />
            <Route path="/turmas/:turmaId/grafo" element={<MeuGrafo />} />
            <Route path="/atividades" element={<MinhasAtividades />} />
            <Route path="/atividades/:tentativaId" element={<RevisaoTentativa />} />
            <Route path="/revisar" element={<Revisar />} />
          </Route>
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </BrowserRouter>
    </SessaoProvider>
  )
}
