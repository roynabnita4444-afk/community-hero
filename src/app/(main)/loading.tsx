export default function MainLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6 animate-pulse">
      {/* Search and Filters Skeleton */}
      <div className="h-12 bg-gray-200 rounded-2xl w-full" />
      <div className="flex gap-2 flex-wrap">
        <div className="h-8 bg-gray-200 rounded-xl w-24" />
        <div className="h-8 bg-gray-200 rounded-xl w-24" />
        <div className="h-8 bg-gray-200 rounded-xl w-24" />
      </div>

      {/* 3 Skeleton Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-3xl border border-gray-150 p-6 flex flex-col gap-4">
            <div className="h-[180px] bg-gray-200 rounded-2xl w-full" />
            <div className="flex justify-between items-center">
              <div className="h-6 bg-gray-200 rounded-lg w-1/3" />
              <div className="h-5 bg-gray-200 rounded-lg w-12" />
            </div>
            <div className="h-4 bg-gray-200 rounded-lg w-full" />
            <div className="h-4 bg-gray-200 rounded-lg w-2/3" />
            <div className="border-t border-gray-100 pt-4 flex justify-between items-center">
              <div className="h-6 bg-gray-200 rounded-full w-20" />
              <div className="h-8 bg-gray-200 rounded-xl w-24" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
