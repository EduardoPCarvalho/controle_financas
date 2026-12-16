import ProfileCard from '../components/ProfileCard'
import SplitSettings from '../components/SplitSettings'
import CategoryManager from '../components/CategoryManager'
import SecurityCard from '../components/SecurityCard'
import BackupCard from '../components/BackupCard'
export default function Profile({ theme, setTheme, go }: { theme: string; setTheme: (t: string) => void; go: (t: string) => void }) {
  return <>
    <ProfileCard theme={theme} setTheme={setTheme} />
    <div className="card" style={{ display: 'grid', gap: 10 }}><button className="btn" onClick={() => go('goals')}>🎯 Metas financeiras</button><button className="btn" onClick={() => go('reports')}>📊 Relatórios</button></div>
    <SplitSettings /><CategoryManager /><SecurityCard /><BackupCard />
    <p className="mut" style={{ margin: '16px 4px' }}>Meu Dinheiro guarda tudo apenas neste aparelho. Nenhuma informação financeira é enviada para servidores.</p>
  </>
}
