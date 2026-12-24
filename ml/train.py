"""
RiceLeafBD — EfficientNetV2 Transfer Learning Training Script
Based on: "Empowering Agricultural Insights: RiceLeafBD" (arXiv:2501.08912)

Outputs saved to --output-dir (default: ../backend):
  - rice_model.keras   (trained Keras 3 model)
  - classes.json       (exact class index -> label mapping)
  - model_meta.json    (image size, metrics, architecture metadata)
  - artifacts/         (training curves, confusion matrix, ROC curves)
"""

from __future__ import annotations

import argparse
import json
import os
import random
from datetime import datetime, timezone
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import seaborn as sns
import tensorflow as tf
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    f1_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import label_binarize
from sklearn.utils.class_weight import compute_class_weight
from tensorflow.keras import layers, models

VALID_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


def set_seed(seed: int) -> None:
    random.seed(seed)
    np.random.seed(seed)
    tf.random.set_seed(seed)


def collect_dataset(data_dir: Path) -> tuple[list[str], list[int], list[str], dict[str, int]]:
    if not data_dir.exists():
        raise FileNotFoundError(
            f"Dataset folder not found: {data_dir}\n"
            "Point --data-dir to the folder containing the 4 class subfolders."
        )

    class_names = sorted(
        d.name for d in data_dir.iterdir() if d.is_dir() and not d.name.startswith(".")
    )
    if len(class_names) < 2:
        raise ValueError(f"Expected at least 2 class folders in {data_dir}, found: {class_names}")

    paths: list[str] = []
    labels: list[int] = []
    counts: dict[str, int] = {}

    for idx, cls in enumerate(class_names):
        cls_files = sorted(
            p for p in (data_dir / cls).iterdir()
            if p.is_file() and p.suffix.lower() in VALID_EXTENSIONS
        )
        counts[cls] = len(cls_files)
        for p in cls_files:
            paths.append(str(p))
            labels.append(idx)

    return paths, labels, class_names, counts


def load_image(path: tf.Tensor, label: tf.Tensor, img_size: int) -> tuple[tf.Tensor, tf.Tensor]:
    raw = tf.io.read_file(path)
    img = tf.image.decode_image(raw, channels=3, expand_animations=False)
    img.set_shape([None, None, 3])
    img = tf.image.resize(img, [img_size, img_size], method=tf.image.ResizeMethod.BILINEAR)
    # Keep pixel range in [0, 255] float32 because EfficientNetV2 has built-in preprocessing.
    img = tf.cast(img, tf.float32)
    return img, label


def build_datasets(
    train_paths: list[str],
    train_labels: list[int],
    val_paths: list[str],
    val_labels: list[int],
    num_classes: int,
    img_size: int,
    batch_size: int,
    seed: int,
) -> tuple[tf.data.Dataset, tf.data.Dataset]:
    train_y = tf.keras.utils.to_categorical(train_labels, num_classes)
    val_y = tf.keras.utils.to_categorical(val_labels, num_classes)

    train_ds = tf.data.Dataset.from_tensor_slices((train_paths, train_y))
    train_ds = train_ds.shuffle(buffer_size=len(train_paths), seed=seed, reshuffle_each_iteration=True)
    train_ds = train_ds.map(lambda p, y: load_image(p, y, img_size), num_parallel_calls=tf.data.AUTOTUNE)
    train_ds = train_ds.batch(batch_size).prefetch(tf.data.AUTOTUNE)

    val_ds = tf.data.Dataset.from_tensor_slices((val_paths, val_y))
    val_ds = val_ds.map(lambda p, y: load_image(p, y, img_size), num_parallel_calls=tf.data.AUTOTUNE)
    val_ds = val_ds.batch(batch_size).prefetch(tf.data.AUTOTUNE)

    return train_ds, val_ds


def build_model(img_size: int, num_classes: int) -> tuple[tf.keras.Model, tf.keras.Model]:
    augmentation = models.Sequential(
        [
            layers.RandomFlip("horizontal_and_vertical"),
            layers.RandomRotation(0.15),
            layers.RandomZoom(0.15),
            layers.RandomTranslation(0.08, 0.08),
            layers.RandomContrast(0.12),
            layers.RandomBrightness(0.12, value_range=(0, 255)),
        ],
        name="augmentation",
    )

    base_model = tf.keras.applications.EfficientNetV2B0(
        include_top=False,
        weights="imagenet",
        input_shape=(img_size, img_size, 3),
        include_preprocessing=True,
    )
    base_model.trainable = False

    inputs = layers.Input(shape=(img_size, img_size, 3), name="leaf_image")
    x = augmentation(inputs)
    x = base_model(x, training=False)
    x = layers.GlobalAveragePooling2D(name="gap")(x)
    x = layers.BatchNormalization(name="head_bn")(x)
    x = layers.Dropout(0.35, name="head_dropout_1")(x)
    x = layers.Dense(128, activation="relu", name="head_dense")(x)
    x = layers.Dropout(0.25, name="head_dropout_2")(x)
    outputs = layers.Dense(num_classes, activation="softmax", name="predictions")(x)

    model = models.Model(inputs, outputs, name="riceleaf_efficientnetv2b0")
    return model, base_model


def plot_history(h1: dict, h2: dict, save_path: Path) -> None:
    acc = h1["accuracy"] + h2["accuracy"]
    val_acc = h1["val_accuracy"] + h2["val_accuracy"]
    loss = h1["loss"] + h2["loss"]
    val_loss = h1["val_loss"] + h2["val_loss"]
    split_epoch = len(h1["accuracy"])

    fig, axes = plt.subplots(1, 2, figsize=(13, 4.5))
    epochs = range(1, len(acc) + 1)

    axes[0].plot(epochs, acc, label="Train Accuracy", color="#1D5C3F", linewidth=2)
    axes[0].plot(epochs, val_acc, label="Val Accuracy", color="#B0720A", linewidth=2)
    axes[0].axvline(split_epoch, color="#56675D", linestyle="--", label="Fine-tuning start")
    axes[0].set_title("Model Accuracy")
    axes[0].set_xlabel("Epoch")
    axes[0].set_ylabel("Accuracy")
    axes[0].legend()
    axes[0].grid(alpha=0.25)

    axes[1].plot(epochs, loss, label="Train Loss", color="#1D5C3F", linewidth=2)
    axes[1].plot(epochs, val_loss, label="Val Loss", color="#A3521E", linewidth=2)
    axes[1].axvline(split_epoch, color="#56675D", linestyle="--", label="Fine-tuning start")
    axes[1].set_title("Model Loss")
    axes[1].set_xlabel("Epoch")
    axes[1].set_ylabel("Loss")
    axes[1].legend()
    axes[1].grid(alpha=0.25)

    plt.tight_layout()
    plt.savefig(save_path, dpi=150)
    plt.close(fig)


def plot_confusion_matrix(y_true: np.ndarray, y_pred: np.ndarray, class_names: list[str], save_path: Path) -> None:
    cm = confusion_matrix(y_true, y_pred)
    fig, ax = plt.subplots(figsize=(7, 5.5))
    sns.heatmap(
        cm,
        annot=True,
        fmt="d",
        cmap="Greens",
        xticklabels=class_names,
        yticklabels=class_names,
        ax=ax,
    )
    ax.set_xlabel("Predicted Label")
    ax.set_ylabel("True Label")
    ax.set_title("Validation Confusion Matrix")
    plt.xticks(rotation=20, ha="right")
    plt.tight_layout()
    plt.savefig(save_path, dpi=150)
    plt.close(fig)


def plot_roc_curves(y_true: np.ndarray, y_probs: np.ndarray, class_names: list[str], save_path: Path) -> dict[str, float]:
    y_bin = label_binarize(y_true, classes=list(range(len(class_names))))
    aucs: dict[str, float] = {}
    fig, ax = plt.subplots(figsize=(7, 5.5))
    colors = ["#8A5A44", "#A3521E", "#1D5C3F", "#B0720A"]

    for i, cls in enumerate(class_names):
        fpr, tpr, _ = roc_curve(y_bin[:, i], y_probs[:, i])
        auc = float(roc_auc_score(y_bin[:, i], y_probs[:, i]))
        aucs[cls] = round(auc, 4)
        ax.plot(fpr, tpr, lw=2, color=colors[i % len(colors)], label=f"{cls} (AUC = {auc:.3f})")

    ax.plot([0, 1], [0, 1], "k--", lw=1, alpha=0.5)
    ax.set_xlabel("False Positive Rate")
    ax.set_ylabel("True Positive Rate")
    ax.set_title("Multi-Class ROC Curves")
    ax.legend(loc="lower right")
    ax.grid(alpha=0.25)
    plt.tight_layout()
    plt.savefig(save_path, dpi=150)
    plt.close(fig)
    return aucs


def main() -> None:
    parser = argparse.ArgumentParser(description="Train EfficientNetV2B0 on RiceLeafBD.")
    parser.add_argument(
        "--data-dir",
        type=Path,
        default=Path("../Reference/Original Images"),
        help="Path to folder containing class subfolders.",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path("../backend"),
        help="Directory where rice_model.keras, classes.json, and model_meta.json will be saved.",
    )
    parser.add_argument("--img-size", type=int, default=224)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--warmup-epochs", type=int, default=12)
    parser.add_argument("--finetune-epochs", type=int, default=25)
    parser.add_argument("--unfreeze-layers", type=int, default=40)
    parser.add_argument("--val-split", type=float, default=0.2)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    set_seed(args.seed)
    data_dir = args.data_dir.resolve()
    output_dir = args.output_dir.resolve()
    artifacts_dir = output_dir / "artifacts"
    output_dir.mkdir(parents=True, exist_ok=True)
    artifacts_dir.mkdir(parents=True, exist_ok=True)

    print(f"TensorFlow version: {tf.__version__}")
    print(f"GPUs available: {tf.config.list_physical_devices('GPU')}")

    paths, labels, class_names, counts = collect_dataset(data_dir)
    print(f"Found {len(paths)} images across {len(class_names)} classes:")
    for cls, count in counts.items():
        print(f"  - {cls}: {count}")

    train_paths, val_paths, train_labels, val_labels = train_test_split(
        paths,
        labels,
        test_size=args.val_split,
        random_state=args.seed,
        stratify=labels,
    )
    print(f"Train split: {len(train_paths)} | Validation split: {len(val_paths)}")

    train_ds, val_ds = build_datasets(
        train_paths, train_labels, val_paths, val_labels,
        num_classes=len(class_names),
        img_size=args.img_size,
        batch_size=args.batch_size,
        seed=args.seed,
    )

    weights_array = compute_class_weight(
        class_weight="balanced",
        classes=np.unique(train_labels),
        y=train_labels,
    )
    class_weight = {i: float(w) for i, w in enumerate(weights_array)}
    print("Class weights:", {class_names[i]: round(w, 3) for i, w in class_weight.items()})

    model, base_model = build_model(args.img_size, len(class_names))
    best_model_path = output_dir / "rice_model.keras"

    # --- Stage 1: Warm up classification head ---
    print("\n--- Stage 1: Training classification head (base frozen) ---")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="categorical_crossentropy",
        metrics=["accuracy"],
    )
    cb_stage1 = [
        tf.keras.callbacks.ModelCheckpoint(
            filepath=str(best_model_path),
            monitor="val_accuracy",
            save_best_only=True,
            verbose=1,
        ),
        tf.keras.callbacks.EarlyStopping(
            monitor="val_loss",
            patience=5,
            restore_best_weights=True,
            verbose=1,
        ),
    ]
    h1 = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=args.warmup_epochs,
        class_weight=class_weight,
        callbacks=cb_stage1,
    )

    # --- Stage 2: Fine-tune top layers of EfficientNetV2B0 ---
    print(f"\n--- Stage 2: Fine-tuning top {args.unfreeze_layers} layers ---")
    base_model.trainable = True
    for layer in base_model.layers[:-args.unfreeze_layers]:
        layer.trainable = False
    # Keep BatchNormalization layers frozen for stable fine-tuning on small datasets
    for layer in base_model.layers:
        if isinstance(layer, layers.BatchNormalization):
            layer.trainable = False

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-4),
        loss="categorical_crossentropy",
        metrics=["accuracy"],
    )
    cb_stage2 = [
        tf.keras.callbacks.ModelCheckpoint(
            filepath=str(best_model_path),
            monitor="val_accuracy",
            save_best_only=True,
            verbose=1,
        ),
        tf.keras.callbacks.ReduceLROnPlateau(
            monitor="val_loss",
            factor=0.3,
            patience=3,
            min_lr=1e-6,
            verbose=1,
        ),
        tf.keras.callbacks.EarlyStopping(
            monitor="val_loss",
            patience=7,
            restore_best_weights=True,
            verbose=1,
        ),
    ]
    h2 = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=args.finetune_epochs,
        class_weight=class_weight,
        callbacks=cb_stage2,
    )

    # Reload best checkpoint saved by val_accuracy
    best_model = tf.keras.models.load_model(best_model_path)

    # --- Evaluate on validation set ---
    print("\n--- Evaluating best model on validation set ---")
    y_true = np.array(val_labels)
    y_probs = best_model.predict(val_ds, verbose=1)
    y_pred = np.argmax(y_probs, axis=1)

    val_accuracy = float(np.mean(y_pred == y_true))
    macro_f1 = float(f1_score(y_true, y_pred, average="macro"))
    report = classification_report(
        y_true, y_pred, target_names=class_names, output_dict=True, zero_division=0
    )
    print(classification_report(y_true, y_pred, target_names=class_names, digits=4, zero_division=0))

    plot_history(h1.history, h2.history, artifacts_dir / "training_curves.png")
    plot_confusion_matrix(y_true, y_pred, class_names, artifacts_dir / "confusion_matrix.png")
    per_class_auc = plot_roc_curves(y_true, y_probs, class_names, artifacts_dir / "roc_curves.png")
    macro_auc = float(np.mean(list(per_class_auc.values())))

    # Save classes.json and model_meta.json
    with open(output_dir / "classes.json", "w", encoding="utf-8") as f:
        json.dump(class_names, f, indent=2)

    meta = {
        "model_name": "RiceLeafBD-EfficientNetV2B0",
        "architecture": "EfficientNetV2B0",
        "paper_reference": "Empowering Agricultural Insights: RiceLeafBD (arXiv:2501.08912)",
        "img_size": args.img_size,
        "preprocessing": "raw_0_255_float32_builtin_efficientnetv2",
        "classes": class_names,
        "num_classes": len(class_names),
        "dataset_counts": counts,
        "total_images": len(paths),
        "train_images": len(train_paths),
        "val_images": len(val_paths),
        "val_accuracy": round(val_accuracy, 4),
        "macro_f1": round(macro_f1, 4),
        "macro_auc": round(macro_auc, 4),
        "per_class_metrics": {
            cls: {
                "precision": round(float(report[cls]["precision"]), 4),
                "recall": round(float(report[cls]["recall"]), 4),
                "f1_score": round(float(report[cls]["f1-score"]), 4),
                "auc": per_class_auc[cls],
                "support": int(report[cls]["support"]),
            }
            for cls in class_names
        },
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "tensorflow_version": tf.__version__,
    }
    with open(output_dir / "model_meta.json", "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    print("\nSaved files:")
    print(f"  - {best_model_path}")
    print(f"  - {output_dir / 'classes.json'}")
    print(f"  - {output_dir / 'model_meta.json'}")
    print(f"  - {artifacts_dir}")
    print(f"\nFinal Validation Accuracy: {val_accuracy * 100:.2f}% | Macro F1: {macro_f1 * 100:.2f}% | Macro AUC: {macro_auc * 100:.2f}%")


if __name__ == "__main__":
    main()
