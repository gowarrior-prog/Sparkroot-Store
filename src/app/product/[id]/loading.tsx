export default function ProductDetailLoading() {
  return (
    <div className="min-h-screen flex flex-col bg-bg text-fg animate-pulse">
      <div className="h-16 border-b border-line/80 bg-bg/90" />
      <main className="flex-1 mx-auto w-full max-w-[1200px] px-6 pt-10 pb-18">
        <div className="flex flex-wrap items-start gap-12">
          <div className="flex-1 basis-[440px] min-w-0 space-y-3">
            <div className="aspect-square w-full rounded-[36px] bg-tile" />
            <div className="flex gap-2.5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-16 w-16 rounded-2xl bg-tile" />
              ))}
            </div>
          </div>
          <div className="flex-1 basis-[380px] min-w-0 space-y-6">
            <div className="h-4 w-40 rounded-full bg-tile" />
            <div className="h-12 w-3/4 rounded-2xl bg-tile" />
            <div className="h-8 w-1/3 rounded-full bg-tile" />
            <div className="h-24 w-full rounded-2xl bg-tile" />
            <div className="h-12 w-full rounded-full bg-tile" />
          </div>
        </div>
      </main>
    </div>
  );
}
