#!/usr/bin/env python3
"""
Feature Detection and Matching for ROOMIX 3D Scanning.
Uses ORB (Oriented FAST and Rotated BRIEF) feature detector/matcher.
Suitable for browser-adjacent processing and backend COLMAP pipelines.
"""

import json
import sys
import numpy as np
import cv2
from pathlib import Path


def detect_and_compute(image_path: Path, n_features: int = 500) -> dict:
    """Detect keypoints and descriptors using ORB."""
    try:
        img = cv2.imread(str(image_path), cv2.IMREAD_GRAYSCALE)
        if img is None:
            print(json.dumps({"error": f"Cannot read image: {image_path}"}), file=sys.stderr)
            sys.exit(1)
        
        orb = cv2.ORB_create(n_features=n_features)
        keypoints, descriptors = orb.detectAndCompute(img, None)
        
        result = {
            "keypoints": len(keypoints) if keypoints else 0,
            "descriptors_shape": list(descriptors.shape) if descriptors is not None else None,
            "descriptors_exists": descriptors is not None and descriptors.size > 0,
            "image_width": img.shape[1],
            "image_height": img.shape[0],
            "success": True
        }
        return result
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)


def match_features(descriptors1: np.ndarray, descriptors2: np.ndarray, 
                   ratio_threshold: float = 0.75) -> dict:
    """Match features between two images using ORB with ratio test."""
    try:
        if descriptors1 is None or descriptors2 is None:
            return {
                "matches": [],
                "good_matches": 0,
                "match_ratio": 0,
                "success": False
            }
        
        # Create BFMatcher object
        bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossRatio=False)
        
        # k-NN match
        matches = bf.knnMatch(descriptors1, descriptors2, k=2)
        
        # Apply ratio test
        good_matches = []
        for m, n in matches:
            if m.distance < ratio_threshold * n.distance:
                good_matches.append(m)
        
        match_ratio = len(good_matches) / max(1, min(len(descriptors1), len(descriptors2)))
        
        result = {
            "matches": len(good_matches),
            "good_matches": len(good_matches),
            "total_descriptors_1": len(descriptors1),
            "total_descriptors_2": len(descriptors2),
            "match_ratio": round(match_ratio, 3),
            "success": True
        }
        return result
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)


def compute_fundamental_matrix(kp1: list, kp2: list, matches: list) -> dict:
    """Compute fundamental matrix using RANSAC to estimate essential matrix."""
    try:
        if len(matches) < 8:
            return {
                "essential_matrix": None,
                "inliers": 0,
                "inlier_ratio": 0,
                "success": False
            }
        
        # Extract location of good matches
        pts1 = np.float32([kp1[m.queryIdx].pt for m in matches]).reshape(-1, 1, 2)
        pts2 = np.float32([kp2[m.trainIdx].pt for m in matches]).reshape(-1, 1, 2)
        
        # Compute fundamental matrix using RANSAC
        F, mask = cv2.findFundamentalMatrix(pts1, pts2, method=cv2.FM_RANSAC, 
                                           ransacReprojThreshold=1.0)
        
        inliers = int(np.sum(mask)) if mask is not None else 0
        inlier_ratio = inliers / len(matches) if matches else 0
        
        result = {
            "essential_matrix": F.tolist() if F is not None else None,
            "inliers": inliers,
            "inlier_ratio": round(inlier_ratio, 3),
            "success": True
        }
        return result
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)


def main():
    if len(sys.argv) < 3:
        print(json.dumps({"error": "Usage: feature_detector.py <image1> <image2>"}), file=sys.stderr)
        sys.exit(1)
    
    img1_path = Path(sys.argv[1])
    img2_path = Path(sys.argv[2])
    
    # Detect and compute features for both images
    result1 = detect_and_compute(img1_path)
    result2 = detect_and_compute(img2_path)
    
    if not result1.get("success") or not result2.get("success"):
        print(json.dumps({"error": "Feature detection failed"}), file=sys.stderr)
        sys.exit(1)
    
    # Load descriptors from the results for matching
    # In a full implementation, we'd persist descriptors or recompute
    # Here we just report the feature counts
    
    result = {
        "image1": {
            "path": str(img1_path),
            "keypoints": result1["keypoints"],
            "width": result1["image_width"],
            "height": result1["image_height"]
        },
        "image2": {
            "path": str(img2_path),
            "keypoints": result2["keypoints"],
            "width": result2["image_width"],
            "height": result2["image_height"]
        },
        "feature_analysis": {
            "total_kp1": result1["keypoints"],
            "total_kp2": result2["keypoints"],
            "suitable_for_matching": result1["keypoints"] >= 200 and result2["keypoints"] >= 200,
            "quality_ratio": min(result1["keypoints"], result2["keypoints"]) / max(1, abs(result1["keypoints"] - result2["keypoints"]))
        },
        "success": True
    }
    
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
