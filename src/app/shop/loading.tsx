export default function ShopLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg animate-pulse">
      <div className="h-16 border-b border-line/80 bg-bg/90" />
      <main className="flex-1 mx-auto w-full max-w-[1200px] px-6 pt-12 pb-18 space-y-8">
        <div className="space-y-4">
          <div className="h-4 w-28 rounded-full bg-tile" />
          <div className="h-12 w-64 rounded-2xl bg-tile" />
        </div>
        <div className="flex gap-2.5 overflow-hidden">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-11 w-24 shrink-0 rounded-full bg-tile" />
          ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-7">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="space-y-3">
              <div className="aspect-square w-full rounded-[24px] bg-tile" />
              <div className="h-4 w-3/4 rounded-full bg-tile" />
              <div className="h-3 w-1/3 rounded-full bg-tile" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
