import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.patches import FancyBboxPatch, ConnectionPatch
import numpy as np

def create_fam_net_diagram():
    """
    Creates a comprehensive diagram showing the FAM-Net V3 Residual architecture
    and training pipeline with CutMix augmentation.
    """
    # Create figure with subplots
    fig = plt.figure(figsize=(20, 14))
    
    # Define colors
    colors = {
        'input': '#E8F4FD',
        'conv': '#FFE6CC', 
        'fam': '#D4EDDA',
        'residual': '#F8D7DA',
        'pool': '#E2E3E5',
        'classifier': '#FFF3CD',
        'cutmix': '#E1ECFF',
        'arrow': '#6C757D'
    }
    
    # Main architecture diagram
    ax1 = plt.subplot2grid((3, 3), (0, 0), colspan=2, rowspan=2)
    ax1.set_xlim(0, 10)
    ax1.set_ylim(0, 12)
    ax1.set_title('FAM-Net V3 Residual Architecture', fontsize=16, fontweight='bold', pad=20)
    ax1.axis('off')
    
    # Input layer
    input_box = FancyBboxPatch((0.5, 10.5), 1.5, 1, boxstyle="round,pad=0.1", 
                               facecolor=colors['input'], edgecolor='black', linewidth=2)
    ax1.add_patch(input_box)
    ax1.text(1.25, 11, 'Input\n3×32×32', ha='center', va='center', fontsize=10, fontweight='bold')
    
    # Stem
    stem_box = FancyBboxPatch((0.5, 9), 1.5, 1, boxstyle="round,pad=0.1",
                              facecolor=colors['conv'], edgecolor='black', linewidth=1)
    ax1.add_patch(stem_box)
    ax1.text(1.25, 9.5, 'Stem Conv\n192×32×32', ha='center', va='center', fontsize=9)
    
    # Stage 1 - 3 Residual FAM Blocks
    stage1_y = 7.5
    for i in range(3):
        block_box = FancyBboxPatch((0.5, stage1_y - i*0.8), 1.5, 0.7, boxstyle="round,pad=0.05",
                                   facecolor=colors['residual'], edgecolor='black', linewidth=1)
        ax1.add_patch(block_box)
        ax1.text(1.25, stage1_y - i*0.8 + 0.35, f'Residual\nFAM Block {i+1}', ha='center', va='center', fontsize=8)
    
    # Pool 1
    pool1_box = FancyBboxPatch((0.5, 4.5), 1.5, 0.5, boxstyle="round,pad=0.05",
                               facecolor=colors['pool'], edgecolor='black', linewidth=1)
    ax1.add_patch(pool1_box)
    ax1.text(1.25, 4.75, 'AvgPool2d\n16×16', ha='center', va='center', fontsize=8)
    
    # Transition 1
    trans1_box = FancyBboxPatch((0.5, 3.5), 1.5, 0.7, boxstyle="round,pad=0.05",
                                facecolor=colors['conv'], edgecolor='black', linewidth=1)
    ax1.add_patch(trans1_box)
    ax1.text(1.25, 3.85, 'Transition\n384×16×16', ha='center', va='center', fontsize=8)
    
    # Stage 2 - 2 Residual FAM Blocks
    stage2_y = 2.5
    for i in range(2):
        block_box = FancyBboxPatch((0.5, stage2_y - i*0.8), 1.5, 0.7, boxstyle="round,pad=0.05",
                                   facecolor=colors['residual'], edgecolor='black', linewidth=1)
        ax1.add_patch(block_box)
        ax1.text(1.25, stage2_y - i*0.8 + 0.35, f'Residual\nFAM Block {i+4}', ha='center', va='center', fontsize=8)
    
    # Pool 2 + Classifier
    classifier_box = FancyBboxPatch((0.5, 0.2), 1.5, 0.8, boxstyle="round,pad=0.05",
                                    facecolor=colors['classifier'], edgecolor='black', linewidth=1)
    ax1.add_patch(classifier_box)
    ax1.text(1.25, 0.6, 'AvgPool + FC\n10 classes', ha='center', va='center', fontsize=9)
    
    # Draw arrows between components
    arrow_positions = [(1.25, 10.5), (1.25, 9.8), (1.25, 8.8), (1.25, 7.3), (1.25, 6.5), 
                      (1.25, 5.7), (1.25, 4.9), (1.25, 4.2), (1.25, 3.2), (1.25, 2.3), (1.25, 1.5), (1.25, 1.0)]
    
    for i in range(len(arrow_positions)-1):
        ax1.arrow(arrow_positions[i][0], arrow_positions[i][1], 0, -0.15, 
                 head_width=0.05, head_length=0.05, fc=colors['arrow'], ec=colors['arrow'])
    
    # FAM Block Detail
    ax2 = plt.subplot2grid((3, 3), (0, 2))
    ax2.set_xlim(0, 6)
    ax2.set_ylim(0, 8)
    ax2.set_title('FAM Block Detail', fontsize=12, fontweight='bold')
    ax2.axis('off')
    
    # Input to FAM block
    fam_input = FancyBboxPatch((2, 7), 2, 0.5, boxstyle="round,pad=0.05",
                               facecolor=colors['input'], edgecolor='black')
    ax2.add_patch(fam_input)
    ax2.text(3, 7.25, 'Input Features', ha='center', va='center', fontsize=9)
    
    # Split into paths
    path_colors = ['#FFB3BA', '#BAFFC9', '#BAE1FF', '#FFFFBA']
    path_names = ['Path 1\n(k=3)', 'Path 2\n(k=5)', 'Path 3\n(k=7)', 'Path 4\n(k=7)']
    
    for i, (color, name) in enumerate(zip(path_colors, path_names)):
        path_box = FancyBboxPatch((0.5 + i*1.2, 5.5), 1, 0.8, boxstyle="round,pad=0.05",
                                  facecolor=color, edgecolor='black')
        ax2.add_patch(path_box)
        ax2.text(1 + i*1.2, 5.9, name, ha='center', va='center', fontsize=7)
        
        # Arrow from input to path
        ax2.arrow(3, 7, -2 + i*1.2, -0.7, head_width=0.1, head_length=0.1, 
                 fc=colors['arrow'], ec=colors['arrow'], alpha=0.7)
    
    # Concatenation
    concat_box = FancyBboxPatch((1.5, 4), 3, 0.5, boxstyle="round,pad=0.05",
                                facecolor=colors['fam'], edgecolor='black')
    ax2.add_patch(concat_box)
    ax2.text(3, 4.25, 'Concatenate + Refine', ha='center', va='center', fontsize=9)
    
    # Arrows from paths to concat
    for i in range(4):
        ax2.arrow(1 + i*1.2, 5.5, 1 - i*0.3, -1, head_width=0.1, head_length=0.1,
                 fc=colors['arrow'], ec=colors['arrow'], alpha=0.7)
    
    # Residual connection
    ax2.arrow(3, 7, 2.5, 0, head_width=0.1, head_length=0.1, fc='red', ec='red', linewidth=2)
    ax2.arrow(5.5, 7, 0, -2.5, head_width=0.1, head_length=0.1, fc='red', ec='red', linewidth=2)
    ax2.arrow(5.5, 4.5, -2, 0, head_width=0.1, head_length=0.1, fc='red', ec='red', linewidth=2)
    ax2.text(5.8, 5.5, 'Residual\nConnection', ha='left', va='center', fontsize=8, color='red')
    
    # CutMix Visualization
    ax3 = plt.subplot2grid((3, 3), (1, 2))
    ax3.set_xlim(0, 6)
    ax3.set_ylim(0, 4)
    ax3.set_title('CutMix Augmentation', fontsize=12, fontweight='bold')
    ax3.axis('off')
    
    # Original images
    img1 = FancyBboxPatch((0.5, 2.5), 1, 1, boxstyle="round,pad=0.05",
                          facecolor='#FFE6E6', edgecolor='black')
    ax3.add_patch(img1)
    ax3.text(1, 3, 'Image A\n(Cat)', ha='center', va='center', fontsize=8)
    
    img2 = FancyBboxPatch((2, 2.5), 1, 1, boxstyle="round,pad=0.05",
                          facecolor='#E6F3FF', edgecolor='black')
    ax3.add_patch(img2)
    ax3.text(2.5, 3, 'Image B\n(Dog)', ha='center', va='center', fontsize=8)
    
    # Mixed image
    mixed_img = FancyBboxPatch((4, 2.5), 1, 1, boxstyle="round,pad=0.05",
                               facecolor=colors['cutmix'], edgecolor='black')
    ax3.add_patch(mixed_img)
    # Add small rectangle to show cut region
    cut_region = patches.Rectangle((4.2, 2.7), 0.3, 0.6, linewidth=2, 
                                  edgecolor='red', facecolor='#FFE6E6', alpha=0.7)
    ax3.add_patch(cut_region)
    ax3.text(4.5, 3, 'Mixed\nImage', ha='center', va='center', fontsize=8)
    
    # Arrows
    ax3.arrow(1.5, 3, 0.4, 0, head_width=0.1, head_length=0.1, fc=colors['arrow'], ec=colors['arrow'])
    ax3.arrow(3, 3, 0.8, 0, head_width=0.1, head_length=0.1, fc=colors['arrow'], ec=colors['arrow'])
    ax3.text(3.5, 3.3, '+', ha='center', va='center', fontsize=16, fontweight='bold')
    
    # Label mixing formula
    ax3.text(3, 1.5, 'Loss = λ × Loss(pred, label_A) +\n(1-λ) × Loss(pred, label_B)', 
             ha='center', va='center', fontsize=9, 
             bbox=dict(boxstyle="round,pad=0.3", facecolor='white', edgecolor='black'))
    
    # Training Pipeline
    ax4 = plt.subplot2grid((3, 3), (2, 0), colspan=3)
    ax4.set_xlim(0, 12)
    ax4.set_ylim(0, 3)
    ax4.set_title('Training Pipeline', fontsize=14, fontweight='bold')
    ax4.axis('off')
    
    # Pipeline components
    pipeline_components = [
        ('Data\nAugmentation', 1, colors['input']),
        ('CutMix\n(50% chance)', 2.5, colors['cutmix']),
        ('FAM-Net V3\nForward Pass', 4.5, colors['fam']),
        ('Loss Calculation\n(Label Smoothing)', 6.5, colors['classifier']),
        ('SGD Optimizer\n+ Cosine LR', 8.5, colors['conv']),
        ('Test-Time\nAugmentation', 10.5, colors['pool'])
    ]
    
    for i, (name, x_pos, color) in enumerate(pipeline_components):
        box = FancyBboxPatch((x_pos-0.6, 1), 1.2, 1, boxstyle="round,pad=0.1",
                             facecolor=color, edgecolor='black', linewidth=1)
        ax4.add_patch(box)
        ax4.text(x_pos, 1.5, name, ha='center', va='center', fontsize=9, fontweight='bold')
        
        # Add arrows between components
        if i < len(pipeline_components) - 1:
            ax4.arrow(x_pos + 0.6, 1.5, 0.3, 0, head_width=0.1, head_length=0.1,
                     fc=colors['arrow'], ec=colors['arrow'])
    
    # Add key metrics and hyperparameters
    metrics_text = """
    Key Hyperparameters:
    • Learning Rate: 0.1 (Cosine Annealing)
    • Batch Size: 128
    • Epochs: 300
    • Weight Decay: 5e-4
    • Base Channels: 192
    • Label Smoothing: 0.1
    • CutMix Alpha: 1.0
    
    Model Stats:
    • Parameters: ~2.8M (estimated)
    • Architecture: Residual + FAM Blocks
    • Target Accuracy: 95%+
    """
    
    ax4.text(0.2, 0.5, metrics_text, ha='left', va='center', fontsize=9,
             bbox=dict(boxstyle="round,pad=0.3", facecolor='#F8F9FA', edgecolor='gray'))
    
    plt.tight_layout()
    plt.savefig('/Users/adithyanca/Downloads/CLOUD PROJECT/fam_net_architecture_diagram.png', 
                dpi=300, bbox_inches='tight', facecolor='white')
    plt.savefig('/Users/adithyanca/Downloads/CLOUD PROJECT/fam_net_architecture_diagram.pdf', 
                bbox_inches='tight', facecolor='white')
    plt.show()
    
    print("✅ Architecture diagram saved as:")
    print("   - fam_net_architecture_diagram.png")
    print("   - fam_net_architecture_diagram.pdf")

def create_training_flow_diagram():
    """
    Creates a detailed training flow diagram showing the epoch-by-epoch process.
    """
    fig, ax = plt.subplots(1, 1, figsize=(14, 10))
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 12)
    ax.set_title('FAM-Net V3 Training Flow Diagram', fontsize=16, fontweight='bold', pad=20)
    ax.axis('off')
    
    # Colors
    colors = {
        'start': '#E8F5E8',
        'process': '#FFF2CC',
        'decision': '#FFE6CC',
        'cutmix': '#E1ECFF',
        'loss': '#F8D7DA',
        'update': '#D1ECF1'
    }
    
    # Start
    start_box = FancyBboxPatch((4, 11), 2, 0.8, boxstyle="round,pad=0.1",
                               facecolor=colors['start'], edgecolor='black', linewidth=2)
    ax.add_patch(start_box)
    ax.text(5, 11.4, 'Start Training\nEpoch Loop', ha='center', va='center', fontsize=10, fontweight='bold')
    
    # Load batch
    batch_box = FancyBboxPatch((4, 9.5), 2, 0.8, boxstyle="round,pad=0.1",
                               facecolor=colors['process'], edgecolor='black')
    ax.add_patch(batch_box)
    ax.text(5, 9.9, 'Load Batch\n(Images, Labels)', ha='center', va='center', fontsize=9)
    
    # CutMix decision
    cutmix_decision = FancyBboxPatch((4, 8), 2, 0.8, boxstyle="round,pad=0.1",
                                     facecolor=colors['decision'], edgecolor='black')
    ax.add_patch(cutmix_decision)
    ax.text(5, 8.4, 'Random < 0.5?\nApply CutMix', ha='center', va='center', fontsize=9)
    
    # CutMix process
    cutmix_yes = FancyBboxPatch((1, 6.5), 2.5, 0.8, boxstyle="round,pad=0.1",
                                facecolor=colors['cutmix'], edgecolor='black')
    ax.add_patch(cutmix_yes)
    ax.text(2.25, 6.9, 'Apply CutMix\nMix Images & Labels', ha='center', va='center', fontsize=9)
    
    # No CutMix
    no_cutmix = FancyBboxPatch((6.5, 6.5), 2.5, 0.8, boxstyle="round,pad=0.1",
                               facecolor=colors['process'], edgecolor='black')
    ax.add_patch(no_cutmix)
    ax.text(7.75, 6.9, 'Use Original\nImages & Labels', ha='center', va='center', fontsize=9)
    
    # Forward pass
    forward_box = FancyBboxPatch((4, 5), 2, 0.8, boxstyle="round,pad=0.1",
                                 facecolor=colors['process'], edgecolor='black')
    ax.add_patch(forward_box)
    ax.text(5, 5.4, 'Forward Pass\nthrough FAM-Net', ha='center', va='center', fontsize=9)
    
    # Loss calculation
    loss_box = FancyBboxPatch((4, 3.5), 2, 0.8, boxstyle="round,pad=0.1",
                              facecolor=colors['loss'], edgecolor='black')
    ax.add_patch(loss_box)
    ax.text(5, 3.9, 'Calculate Loss\n(CutMix or Regular)', ha='center', va='center', fontsize=9)
    
    # Backward pass
    backward_box = FancyBboxPatch((4, 2), 2, 0.8, boxstyle="round,pad=0.1",
                                  facecolor=colors['update'], edgecolor='black')
    ax.add_patch(backward_box)
    ax.text(5, 2.4, 'Backward Pass\n& Update Weights', ha='center', va='center', fontsize=9)
    
    # End epoch
    end_epoch = FancyBboxPatch((4, 0.5), 2, 0.8, boxstyle="round,pad=0.1",
                               facecolor=colors['start'], edgecolor='black')
    ax.add_patch(end_epoch)
    ax.text(5, 0.9, 'End Epoch\nUpdate LR Schedule', ha='center', va='center', fontsize=9)
    
    # Draw arrows
    arrows = [
        (5, 11, 5, 10.3),      # Start to batch
        (5, 9.5, 5, 8.8),      # Batch to decision
        (4.2, 8, 2.8, 7.3),    # Decision to CutMix (Yes)
        (5.8, 8, 7.2, 7.3),    # Decision to No CutMix (No)
        (2.25, 6.5, 4.2, 5.8), # CutMix to forward
        (7.75, 6.5, 5.8, 5.8), # No CutMix to forward
        (5, 5, 5, 4.3),        # Forward to loss
        (5, 3.5, 5, 2.8),      # Loss to backward
        (5, 2, 5, 1.3),        # Backward to end
        (4, 0.9, 1, 0.9),      # Loop back (curved)
    ]
    
    for x1, y1, x2, y2 in arrows[:-1]:
        ax.arrow(x1, y1, x2-x1, y2-y1, head_width=0.1, head_length=0.1, 
                fc='black', ec='black')
    
    # Loop back arrow (curved)
    ax.annotate('', xy=(1, 11.4), xytext=(4, 0.9),
                arrowprops=dict(arrowstyle='->', lw=1.5, color='red',
                               connectionstyle="arc3,rad=-0.3"))
    ax.text(0.5, 6, 'Next\nEpoch', ha='center', va='center', fontsize=9, color='red', fontweight='bold')
    
    # Add labels for decision branches
    ax.text(3, 7.5, 'Yes\n(50%)', ha='center', va='center', fontsize=8, color='blue')
    ax.text(7, 7.5, 'No\n(50%)', ha='center', va='center', fontsize=8, color='blue')
    
    # Add side notes
    side_notes = """
    Training Details:
    
    • 300 epochs total
    • SGD with momentum (0.9)
    • Cosine annealing LR
    • Label smoothing (0.1)
    • Weight decay (5e-4)
    • Batch size: 128
    
    CutMix Details:
    • Applied randomly (50%)
    • Beta distribution (α=1.0)
    • Pixel-ratio adjusted λ
    • Mixed loss calculation
    
    Evaluation:
    • Test-time augmentation
    • Horizontal flip averaging
    • Target: 95%+ accuracy
    """
    
    ax.text(8.5, 4, side_notes, ha='left', va='center', fontsize=8,
            bbox=dict(boxstyle="round,pad=0.3", facecolor='#F8F9FA', edgecolor='gray'))
    
    plt.tight_layout()
    plt.savefig('/Users/adithyanca/Downloads/CLOUD PROJECT/fam_net_training_flow.png', 
                dpi=300, bbox_inches='tight', facecolor='white')
    plt.savefig('/Users/adithyanca/Downloads/CLOUD PROJECT/fam_net_training_flow.pdf', 
                bbox_inches='tight', facecolor='white')
    plt.show()
    
    print("✅ Training flow diagram saved as:")
    print("   - fam_net_training_flow.png")
    print("   - fam_net_training_flow.pdf")

if __name__ == "__main__":
    print("🎨 Creating FAM-Net V3 Architecture Diagrams...")
    print("=" * 50)
    
    # Create the main architecture diagram
    create_fam_net_diagram()
    print()
    
    # Create the training flow diagram
    create_training_flow_diagram()
    
    print("\n" + "=" * 50)
    print("✅ All diagrams created successfully!")
    print("📁 Check the CLOUD PROJECT folder for the generated files.")
