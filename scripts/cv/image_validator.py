#!/usr/bin/env python3
"""
Image Quality Validator for ROOMIX 3D Scanning.
Assesses image quality for photogrammetry: blur, lighting, minimum size, etc.
"""

import json
import sys
import math
import numpy as np
from pathlib import Path
from PIL import Image, ImageFilter


def compute_laplacian_variance(image_path: Path) -> float:
    """Compute Laplacian variance to assess blur. Higher = sharper."""
    try:
        img = Image.open(image_path).convert('L')
        arr = np.array(img.filter(ImageFilter.GaussianBlur(radius=1.0)))
        # Laplacian kernel
        kernel = np.array([
            [1, 4, 1],
            [4, -24, 4],
            [1, 4, 1]
        ])
        # Apply kernel (valid only for interior pixels)
        interior = arr[1:-1, 1:-1]
        convolved = np.convolve(interior.ravel(), kernel.ravel(), mode='same')
        variance = float(np.var(convolved))
        return round(variance, 2)
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)


def check_minimum_size(image_path: Path, min_width: int = 128, min_height: int = 96) -> dict:
    """Check if image meets minimum resolution requirements."""
    try:
        img = Image.open(image_path)
        w, h = img.size
        return {
            "width": w,
            "height": h,
            "meets_minimum": w >= min_width and h >= min_height,
            "min_width": min_width,
            "min_height": min_height
        }
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)


def analyze_image_quality(image_path: Path) -> dict:
    """Full quality analysis: blur, size, lighting."""
    try:
        img = Image.open(image_path)
        w, h = img.size
        
        # Laplacian variance for blur
        gray = img.convert('L')
        arr = np.array(gray.filter(ImageFilter.GaussianBlur(radius=1.0)))
        kernel = np.array([[1, 4, 1], [4, -24, 4], [1, 4, 1]])
        interior = arr[1:-1, 1:-1]
        if interior.size > 0:
            convolved = np.convolve(interior.ravel(), kernel.ravel(), mode='same')
            laplacian_var = float(np.var(convolved))
        else:
            laplacian_var = 0.0
        
        # Basic lighting assessment - average brightness
        avg_brightness = float(np.mean(arr))
        
        # Check if image is too dark or too bright
        too_dark = avg_brightness < 50
        too_bright = avg_brightness > 200
        
        result = {
            "width": w,
            "height": h,
            "meets_minimum_size": w >= 128 and h >= 96,
            "blur_laplacian_variance": round(laplacian_var, 2),
            "is_blurry": laplacian_var < 100,
            "average_brightness": round(avg_brightness, 1),
            "too_dark": too_dark,
            "too_bright": too_bright,
            "quality_score": max(0, 100 - max(0, (100 - laplacian_var) * 0.3 - abs(avg_brightness - 128) * 0.2))
        }
        return result
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No image path provided"}), file=sys.stderr)
        sys.exit(1)
    
    image_path = Path(sys.argv[1])
    if not image_path.exists():
        print(json.dumps({"error": f"Image not found: {image_path}"}), file=sys.stderr)
        sys.exit(1)
    
    analysis = analyze_image_quality(image_path)
    print(json.dumps(analysis, indent=2))


if __name__ == "__main__":
    main()
