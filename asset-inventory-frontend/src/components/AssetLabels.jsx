import { forwardRef, useState } from "react";
import ReactDOM from "react-dom";
import QRCode from "qrcode.react";
import "./AssetLabels.css";

const AssetLabels = forwardRef(({ assets = [] }, ref) => {
  const [container] = useState(() => {
    let el = document.getElementById("asset-print-root");
    if (!el) {
      el = document.createElement("div");
      el.id = "asset-print-root";
      document.body.appendChild(el);
    }
    return el;
  });

  if (!container || assets.length === 0) {
    return null;
  }

  const content = (
    <div ref={ref} className="print-sheet">
      {assets.map((asset, idx) => (
        <div
          className="asset-label"
          key={`${asset._id || asset.assetCode || idx}-${idx}`}
        >
          <div className="qr-box">
            <QRCode
              value={asset.assetCode || ""}
              size={60} // ~16mm @96dpi
              level="M"
              includeMargin={false}
            />
          </div>
          <div className="label-info">
            <div className="label-title">资产管理牌</div>
            <div className="label-code">{asset.assetCode || "N/A"}</div>
          </div>
        </div>
      ))}
    </div>
  );

  return ReactDOM.createPortal(content, container);
});

AssetLabels.displayName = "AssetLabels";

export default AssetLabels;
