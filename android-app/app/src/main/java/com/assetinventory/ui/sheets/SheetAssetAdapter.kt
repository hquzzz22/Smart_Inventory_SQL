package com.assetinventory.ui.sheets

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.assetinventory.data.models.SheetAsset
import com.assetinventory.databinding.ItemSheetAssetBinding

class SheetAssetAdapter(
    private val assets: List<SheetAsset>,
    private val onItemClick: (SheetAsset) -> Unit
) : RecyclerView.Adapter<SheetAssetAdapter.SheetAssetViewHolder>() {
    
    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): SheetAssetViewHolder {
        val binding = ItemSheetAssetBinding.inflate(
            LayoutInflater.from(parent.context),
            parent,
            false
        )
        return SheetAssetViewHolder(binding)
    }
    
    override fun onBindViewHolder(holder: SheetAssetViewHolder, position: Int) {
        holder.bind(assets[position])
    }
    
    override fun getItemCount() = assets.size
    
    inner class SheetAssetViewHolder(
        private val binding: ItemSheetAssetBinding
    ) : RecyclerView.ViewHolder(binding.root) {
        
        fun bind(asset: SheetAsset) {
            binding.apply {
                tvAssetCode.text = asset.assetCode
                tvAssetName.text = asset.assetName
                tvArea.text = asset.area ?: "N/A"
                tvDepartment.text = asset.departmentName ?: (asset.departmentCode ?: "N/A")
                
                // Check status
                checkboxChecked.isChecked = asset.checked
                checkboxChecked.setOnCheckedChangeListener { _, _ ->
                    onItemClick(asset)
                }
                
                // Show checked info
                if (asset.checked) {
                    tvCheckedInfo.text = "Đã kiểm bởi: ${asset.checkedBy ?: "N/A"}"
                    tvCheckedInfo.visibility = android.view.View.VISIBLE
                } else {
                    tvCheckedInfo.visibility = android.view.View.GONE
                }
                
                // Visual indicator
                root.setBackgroundColor(
                    if (asset.checked) {
                        android.graphics.Color.parseColor("#E8F5E9") // Light green
                    } else {
                        android.graphics.Color.parseColor("#FFFFFF") // White
                    }
                )
            }
        }
    }
}







































































