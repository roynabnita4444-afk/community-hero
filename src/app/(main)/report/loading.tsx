export default function ReportLoading() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8 animate-pulse">
      {/* Back button */}
      <div className="h-4 bg-gray-200 rounded-md w-24 mb-6" />

      {/* Form Card */}
      <div className="bg-white rounded-3xl border border-gray-150 p-6 sm:p-8 flex flex-col gap-6">
        <div className="h-6 bg-gray-200 rounded-md w-1/3" />
        
        {/* Upload box */}
        <div className="h-[200px] bg-gray-200 rounded-2xl w-full" />

        {/* Input field */}
        <div className="flex flex-col gap-2">
          <div className="h-4 bg-gray-200 rounded-md w-16" />
          <div className="h-10 bg-gray-200 rounded-xl w-full" />
        </div>

        {/* Description field */}
        <div className="flex flex-col gap-2">
          <div className="h-4 bg-gray-200 rounded-md w-24" />
          <div className="h-28 bg-gray-200 rounded-xl w-full" />
        </div>

        {/* Two columns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-2">
            <div className="h-4 bg-gray-200 rounded-md w-20" />
            <div className="h-10 bg-gray-200 rounded-xl w-full" />
          </div>
          <div className="flex flex-col gap-2">
            <div className="h-4 bg-gray-200 rounded-md w-20" />
            <div className="h-10 bg-gray-200 rounded-xl w-full" />
          </div>
        </div>

        {/* Map box */}
        <div className="h-[250px] bg-gray-200 rounded-2xl w-full" />

        {/* Button */}
        <div className="h-12 bg-gray-200 rounded-xl w-full mt-4" />
      </div>
    </div>
  );
}
