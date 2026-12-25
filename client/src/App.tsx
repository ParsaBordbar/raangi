function App() {
  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 relative overflow-hidden flex items-center justify-center">
      <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-purple-600/30 blur-3xl animate-pulse" />
      <div className="absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full bg-blue-600/30 blur-3xl animate-pulse" />

      <div className="relative z-10 text-center space-y-6 px-6">
        <h1 className="text-6xl font-bold leading-tight tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 bg-clip-text text-transparent">
          Raangi
        </h1>
        <p className="text-neutral-400 text-xl leading-relaxed">
          Color palettes, coming soon.
        </p>
      </div>
    </main>
  )
}

export default App