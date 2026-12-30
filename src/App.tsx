import { BrowserRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const queryClient = new QueryClient()

export default function App() {
  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <main className="grid min-h-dvh place-items-center">
          <h1 className="font-heading text-3xl font-bold text-primary">
            Controle Financeiro
          </h1>
        </main>
      </QueryClientProvider>
    </BrowserRouter>
  )
}
