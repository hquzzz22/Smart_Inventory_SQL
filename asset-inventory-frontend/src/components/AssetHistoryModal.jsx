import { useState, useEffect } from "react";
import { auditLogService } from "../services/auditLogService";

function AssetHistoryModal({ asset, onClose }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, [asset._id]);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const data = await auditLogService.getAssetHistory(asset._id);
      console.log("📜 Asset History Data:", data);
      console.log("📜 Logs:", data.logs);

      // Log chi tiết từng log
      data.logs?.forEach((log, idx) => {
        console.log(`Log #${idx + 1}:`, {
          action: log.action,
          hasChanges: !!log.changes,
          hasFields: !!log.changes?.fields,
          fieldsCount: log.changes?.fields
            ? Object.keys(log.changes.fields).length
            : 0,
          changes: log.changes,
        });
      });

      setLogs(data.logs || []);
    } catch (err) {
      console.error("Error loading history:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString("vi-VN");
  };

  const getActionBadge = (actionType) => {
    const badges = {
      create: { text: "Tạo mới", className: "bg-green-100 text-green-800" },
      update: { text: "Cập nhật", className: "bg-blue-100 text-blue-800" },
      delete: { text: "Xóa", className: "bg-red-100 text-red-800" },
    };
    const badge = badges[actionType] || badges.update;
    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-semibold ${badge.className}`}
      >
        {badge.text}
      </span>
    );
  };

  // Mapping tên field sang tiếng Việt
  const fieldNameMap = {
    assetCode: "Mã tài sản",
    assetName: "Tên tài sản",
    factoryShortName: "Nhà máy",
    area: "Khu vực",
    departmentCode: "Mã bộ phận",
    departmentNameZh: "Tên bộ phận",
    epc: "EPC",
    partNumber: "Part Number",
    specification: "Đặc điểm kỹ thuật",
    assetStatus: "Trạng thái",
    assetSource: "Nguồn gốc",
    assetId: "ID tài sản",
    purchaseDate: "Ngày mua",
    originalValue: "Giá trị ban đầu",
    currency: "Tiền tệ",
    manufacturer: "Nhà sản xuất",
    createdBy: "Người tạo",
  };

  const formatValue = (value, fieldName) => {
    if (value === null || value === undefined || value === "") {
      return <span className="text-gray-400 italic">(trống)</span>;
    }

    // Format date
    if (fieldName === "purchaseDate" && value) {
      return new Date(value).toLocaleDateString("vi-VN");
    }

    // Format number with thousand separator
    if (fieldName === "originalValue" && typeof value === "number") {
      return value.toLocaleString("vi-VN");
    }

    return String(value);
  };

  const renderChanges = (log) => {
    if (log.action === "create") {
      return (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <div className="flex items-center gap-2 text-green-800">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            <span className="font-semibold">Tạo tài sản mới</span>
          </div>
          {log.metadata?.source === "import" && (
            <div className="mt-2 text-sm text-green-700">
              📥 Import từ file:{" "}
              <span className="font-medium">{log.metadata.fileName}</span>
              {log.metadata.rowNumber && ` (Dòng ${log.metadata.rowNumber})`}
            </div>
          )}
        </div>
      );
    }

    if (log.action === "delete") {
      return (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="flex items-center gap-2 text-red-800">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <span className="font-semibold">Đã xóa tài sản này</span>
          </div>
        </div>
      );
    }

    if (log.action === "update") {
      let changedFields = {};

      // Ưu tiên sử dụng changes.fields nếu có
      if (log.changes?.fields && Object.keys(log.changes.fields).length > 0) {
        changedFields = log.changes.fields;
      }
      // Nếu không có fields, tự động so sánh old vs new
      else if (log.changes?.old && log.changes?.new) {
        const oldData = log.changes.old;
        const newData = log.changes.new;

        // So sánh tất cả các field
        const allKeys = new Set([
          ...Object.keys(oldData),
          ...Object.keys(newData),
        ]);

        allKeys.forEach((key) => {
          // Bỏ qua các field hệ thống
          if (
            key === "_id" ||
            key === "__v" ||
            key === "createdAt" ||
            key === "updatedAt" ||
            key === "printCount"
          ) {
            return;
          }

          const oldValue = oldData[key];
          const newValue = newData[key];

          // So sánh giá trị
          const oldStr =
            oldValue === null || oldValue === undefined ? "" : String(oldValue);
          const newStr =
            newValue === null || newValue === undefined ? "" : String(newValue);

          if (oldStr !== newStr) {
            changedFields[key] = {
              old: oldValue,
              new: newValue,
            };
          }
        });
      } else {
        console.warn("No changes data in log:", log);
        return (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <div className="text-sm text-yellow-800">
              ⚠️ Không có chi tiết thay đổi (dữ liệu log không đầy đủ)
            </div>
            <details className="mt-2">
              <summary className="text-xs text-yellow-600 cursor-pointer hover:text-yellow-800">
                Xem dữ liệu raw
              </summary>
              <pre className="mt-2 text-xs bg-white p-2 rounded overflow-auto max-h-40">
                {JSON.stringify(log, null, 2)}
              </pre>
            </details>
          </div>
        );
      }

      const changedFieldKeys = Object.keys(changedFields);

      if (changedFieldKeys.length === 0) {
        return (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
            <div className="text-sm text-gray-600 italic">
              ℹ️ Không có trường nào thay đổi
            </div>
          </div>
        );
      }

      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-blue-800 font-semibold text-sm">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
            </svg>
            Đã cập nhật {changedFieldKeys.length} trường:
          </div>

          <div className="space-y-3 bg-gray-50 rounded-lg p-3">
            {changedFieldKeys.map((field, idx) => {
              const change = changedFields[field];
              const fieldLabel = fieldNameMap[field] || field;

              return (
                <div
                  key={field}
                  className="bg-white rounded-lg border border-gray-200 p-3"
                >
                  <div className="font-semibold text-gray-900 text-sm mb-2 flex items-center gap-2">
                    <span className="bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded text-xs">
                      #{idx + 1}
                    </span>
                    {fieldLabel}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {/* Giá trị cũ */}
                    <div className="bg-red-50 rounded-lg p-2 border border-red-200">
                      <div className="text-xs font-semibold text-red-700 mb-1 flex items-center gap-1">
                        <svg
                          className="w-3 h-3"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                            clipRule="evenodd"
                          />
                        </svg>
                        Giá trị cũ:
                      </div>
                      <div className="text-sm text-red-900 break-words">
                        {formatValue(change.old, field)}
                      </div>
                    </div>

                    {/* Giá trị mới */}
                    <div className="bg-green-50 rounded-lg p-2 border border-green-200">
                      <div className="text-xs font-semibold text-green-700 mb-1 flex items-center gap-1">
                        <svg
                          className="w-3 h-3"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                            clipRule="evenodd"
                          />
                        </svg>
                        Giá trị mới:
                      </div>
                      <div className="text-sm text-green-900 break-words font-medium">
                        {formatValue(change.new, field)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
        <div className="text-sm text-gray-500 italic">
          Không rõ loại thay đổi (action: {log.action})
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-4 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-white">Lịch Sử Tài Sản</h2>
            <p className="text-sm text-indigo-100 mt-1">
              {asset.assetCode} - {asset.assetName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 text-2xl font-bold"
          >
            ×
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              <p className="mt-2 text-gray-600">Đang tải lịch sử...</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <p>Chưa có lịch sử thay đổi nào</p>
            </div>
          ) : (
            <div className="space-y-4">
              {logs.map((log) => (
                <div
                  key={log._id}
                  className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      {getActionBadge(log.action)}
                      <span className="text-sm text-gray-600">
                        {formatDate(log.createdAt)}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-gray-900">
                        {log.performedBy}
                      </div>
                      {log.performedByName && (
                        <div className="text-xs text-gray-500">
                          {log.performedByName}
                        </div>
                      )}
                    </div>
                  </div>

                  {renderChanges(log)}

                  {log.metadata?.source && (
                    <div className="mt-2 pt-2 border-t border-gray-100">
                      <span className="text-xs text-gray-500">
                        Nguồn: {log.metadata.source}
                        {log.metadata.fileName && ` (${log.metadata.fileName})`}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="sticky bottom-0 bg-gray-50 px-6 py-4 border-t border-gray-200">
          <button
            onClick={onClose}
            className="w-full px-6 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-50 transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

export default AssetHistoryModal;
