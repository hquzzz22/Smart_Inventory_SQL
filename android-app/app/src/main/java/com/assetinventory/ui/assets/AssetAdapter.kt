package com.assetinventory.ui.assets

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.assetinventory.data.models.Asset
import com.assetinventory.databinding.ItemAssetBinding

class AssetAdapter(
    private val assets: List<Asset>,
    private val onItemClick: (Asset) -> Unit
) : RecyclerView.Adapter<AssetAdapter.AssetViewHolder>() {
    
    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): AssetViewHolder {
        val binding = ItemAssetBinding.inflate(
            LayoutInflater.from(parent.context),
            parent,
            false
        )
        return AssetViewHolder(binding)
    }
    
    override fun onBindViewHolder(holder: AssetViewHolder, position: Int) {
        holder.bind(assets[position])
    }
    
    override fun getItemCount() = assets.size
    
    inner class AssetViewHolder(
        private val binding: ItemAssetBinding
    ) : RecyclerView.ViewHolder(binding.root) {
        
        fun bind(asset: Asset) {
            binding.apply {
                tvAssetCode.text = asset.assetCode
                tvAssetName.text = asset.assetName
                tvFactory.text = asset.factoryShortName ?: "N/A"
                tvDepartment.text = asset.departmentNameZh ?: "N/A"
                tvStatus.text = asset.assetStatus ?: "N/A"
                
                root.setOnClickListener {
                    onItemClick(asset)
                }
            }
        }
    }
}







































































































