import { useState } from "react";
import { importService } from "../services/importService";
import { saveAs } from "file-saver";

function ImportAssetModal({ onClose, onImportSuccess }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleDownloadTemplate = async () => {
    try {
      const blob = await importService.downloadTemplate();
      saveAs(blob, "Template_Import_Tai_San.xlsx");
    } catch (err) {
      alert("Không thể tải template: " + err.message);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Kiểm tra định dạng file
    const validTypes = [
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];

    if (!validTypes.includes(file.type)) {
      setError("Chỉ chấp nhận file Excel (.xls, .xlsx)");
      return;
    }

    // Kiểm tra kích thước (10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError("File không được vượt quá 10MB");
      return;
    }

    setSelectedFile(file);
    setError("");
    setResult(null);
  };

  const handleImport = async () => {
    if (!selectedFile) {
      setError("Vui lòng chọn file Excel");
      return;
    }

    setUploading(true);
    setError("");
    setResult(null);

    try {
      const data = await importService.importAssets(
        selectedFile,
        (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          setUploadProgress(percentCompleted);
        }
      );

      setResult(data);

      if (data.summary.success > 0) {
        setTimeout(() => {
          onImportSuccess();
        }, 2000);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Lỗi khi import file");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-4 flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">
            Import Tài Sản từ Excel
          </h2>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 text-2xl font-bold"
          >
            ×
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Hướng dẫn */}
          <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
            <h3 className="font-semibold text-blue-900 mb-2">
              📋 Hướng dẫn import:
            </h3>
            <ol className="list-decimal list-inside text-sm text-blue-800 space-y-1">
              <li>Tải file mẫu Excel</li>
              <li>Điền thông tin tài sản vào file (giữ nguyên tên cột)</li>
              <li>Chọn file đã điền và nhấn "Bắt đầu Import"</li>
            </ol>
          </div>

          {/* Download Template */}
          <div>
            <button
              onClick={handleDownloadTemplate}
              className="w-full px-4 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              Tải File Mẫu Excel
            </button>
          </div>

          {/* File Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Chọn file Excel <span className="text-red-500">*</span>
            </label>
            <input
              type="file"
              accept=".xls,.xlsx"
              onChange={handleFileSelect}
              disabled={uploading}
              className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg focus:border-green-500 focus:outline-none disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
            {selectedFile && (
              <p className="mt-2 text-sm text-gray-600">
                📄 <strong>{selectedFile.name}</strong> (
                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
              </p>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg">
              {error}
            </div>
          )}

          {/* Upload Progress */}
          {uploading && (
            <div>
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Đang upload...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-green-500 transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Result Summary */}
          {result && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {result.summary.total}
                  </div>
                  <div className="text-sm text-blue-800">Tổng số</div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {result.summary.success}
                  </div>
                  <div className="text-sm text-green-800">Thành công</div>
                </div>
                <div className="bg-red-50 p-4 rounded-lg text-center">
                  <div className="text-2xl font-bold text-red-600">
                    {result.summary.error}
                  </div>
                  <div className="text-sm text-red-800">Lỗi</div>
                </div>
              </div>

              {/* Error Details */}
              {result.errors && result.errors.length > 0 && (
                <div className="max-h-64 overflow-y-auto border border-red-200 rounded-lg">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-red-50 sticky top-0">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-semibold text-red-900">
                          Dòng
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-semibold text-red-900">
                          Trường
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-semibold text-red-900">
                          Lỗi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {result.errors.map((error, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2 text-sm text-gray-900">
                            {error.row}
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-600">
                            {error.field}
                          </td>
                          <td className="px-4 py-2 text-sm text-red-600">
                            {error.message}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {result.hasMoreErrors && (
                    <div className="p-2 bg-yellow-50 text-center text-sm text-yellow-800">
                      Còn nhiều lỗi khác...
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
            <button
              onClick={onClose}
              disabled={uploading}
              className="px-6 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {result && result.summary.success > 0 ? "Đóng" : "Hủy"}
            </button>
            {!result && (
              <button
                onClick={handleImport}
                disabled={!selectedFile || uploading}
                className="px-6 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg text-sm font-semibold hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {uploading ? "Đang import..." : "Bắt đầu Import"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ImportAssetModal;
