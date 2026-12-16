import { Component, type ReactNode } from 'react'
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  render() {
    if (!this.state.error) return this.props.children
    return <main><div className="card"><h1>Algo deu errado 😕</h1><p className="mut" style={{ margin: '10px 0' }}>Seus dados continuam salvos neste aparelho. Tente recarregar o app. Se o problema persistir, restaure um backup pelo Perfil.</p>
      <button className="btn" onClick={() => location.reload()}>Recarregar</button></div></main>
  }
}
