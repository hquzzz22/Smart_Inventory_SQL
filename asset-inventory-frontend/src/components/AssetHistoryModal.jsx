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

  const renderChanges = (log) => {
    if (log.action === "create") {
      return <div className="text-sm text-gray-600">Tạo tài sản mới</div>;
    }

    if (log.action === "delete") {
      return <div className="text-sm text-red-600">Đã xóa tài sản này</div>;
    }

    if (log.action === "update" && log.changes?.fields) {
      const changedFields = Object.keys(log.changes.fields);
      return (
        <div className="space-y-2">
          {changedFields.map((field) => {
            const change = log.changes.fields[field];
            return (
              <div key={field} className="text-sm">
                <span className="font-semibold text-gray-700">{field}:</span>
                <div className="ml-4 mt-1">
                  <div className="text-red-600">
                    Cũ: {JSON.stringify(change.old) || "(trống)"}
                  </div>
                  <div className="text-green-600">
                    Mới: {JSON.stringify(change.new) || "(trống)"}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    return null;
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
