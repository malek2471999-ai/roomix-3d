#!/usr/bin/env python3
"""
Camera Pose Estimation for ROOMIX 3D Scanning.
Estimates camera poses from feature matches using essential matrix decomposition.
"""

import json
import sys
import numpy as np
from pathlib import Path


def estimate_pose(fundamental_matrix: np.ndarray, kp1: list, kp2: list, 
                  matches: list) -> dict:
    """
    Estimate camera pose from fundamental matrix.
    Returns possible poses and translation/rotation matrices.
    """
    try:
        if fundamental_matrix is None or fundamental_matrix.tolist() is None:
            return {"poses": [], "success": False}
        
        # Recover pose from fundamental matrix
        # K is camera intrinsics matrix (approximate)
        # For simplicity, assume normalized camera coordinates
        E = fundamental_matrix  # In a full pipeline, we'd use essential matrix
        
        # Recover rotation and translation from essential matrix
        # This gives us up to 4 possible poses
        possible_R, possible_t = cv2.recoverPose(E, 
                                                  np.array([[0]]),  # Placeholder points
                                                  np.array([[0]]),  # Placeholder points
                                                  focal=1.0,  # approximate
                                                  pp=(0., 0.))  # principal point
        
        result = {
            "num_poses": 0,
            "rotation_matrices": [],
            "translation_vectors": [],
            "success": False
        }
        
        # Try to get actual poses if we have corresponding points
        if len(matches) >= 8:
            # Extract points
            pts1 = np.float32([kp1[m.queryIdx].pt for m in matches]).reshape(-1, 1, 2)
            pts2 = np.float32([kp2[m.trainIdx].pt for m in matches]).reshape(-1, 1, 2)
            
            # Recover pose
            _, R, t, mask = cv2.recoverPose(fundamental_matrix, pts1, pts2,
                                           focal=1.0, pp=(0., 0.))
            
            inlier_count = int(np.sum(mask)) if mask is not None else 0
            
            result = {
                "num_poses": 1,
                "rotation_matrices": [R.tolist()],
                "translation_vectors": [t.tolist()],
                "inliers": inlier_count,
                "inlier_ratio": round(inlier_count / len(matches), 3) if matches else 0,
                "success": True
            }
        
        return result
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)


def triangulate_points(projection_matrices: list, normalized_points: list) -> dict:
    """
    Triangulate 3D points from 2D correspondences across multiple views.
    Uses DLT (Direct Linear Transform) method.
    """
    try:
        if not projection_matrices or not normalized_points:
            return {"points_3d": [], "success": False}
        
        # Convert to numpy arrays
        pts_4d = cv2.triangulatePoints(
            projection_matrices[0], projection_matrices[1],
            *normalized_points
        )
        
        # Convert from homogeneous to Euclidean
        pts_3d = pts_4d[:3] / pts_4d[3]
        
        result = {
            "points_3d": pts_3d.T.tolist(),
            "point_count": pts_3d.shape[1],
            "success": True
        }
        return result
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)


def main():
    if len(sys.argv) < 4:
        print(json.dumps({"error": "Usage: pose_estimation.py <fundamental_matrix_json> <kp1_json> <kp2_json> <matches_json>"}), file=sys.stderr)
        sys.exit(1)
    
    try:
        F = np.array(json.loads(sys.argv[1]))
        kp1_data = json.loads(sys.argv[2])
        kp2_data = json.loads(sys.argv[3])
        matches_data = json.loads(sys.argv[4])
        
        # Parse keypoints
        kp1 = [cv2.KeyPoint(x=kp1_data[i]['x'], y=kp1_data[i]['y'], 
                           size=kp1_data[i].get('size', 1), 
                           angle=kp1_data[i].get('angle', 0),
                           response=kp1_data[i].get('response', 0),
                           octave=kp1_data[i].get('octave', 0),
                           class_id=kp1_data[i].get('class_id', ''))
               for i in range(len(kp1_data))]
        
        kp2 = [cv2.KeyPoint(x=kp2_data[i]['x'], y=kp2_data[i]['y'],
                           size=kp2_data[i].get('size', 1),
                           angle=kp2_data[i].get('angle', 0),
                           response=kp2_data[i].get('response', 0),
                           octave=kp2_data[i].get('octave', 0),
                           class_id=kp2_data[i].get('class_id', ''))
               for i in range(len(kp2_data))]
        
        matches = [cv2.DMatch(m['queryIdx'], m['trainIdx'], m['distance']) 
                   for m in matches_data]
        
        # Estimate pose
        pose_result = estimate_pose(F, kp1, kp2, matches)
        
        # Parse matches for output
        match_objects = []
        for m in matches_data:
            match_objects.append({
                "queryIdx": m.queryIdx,
                "trainIdx": m.trainIdx,
                "distance": m.distance
            })
        
        result = {
            "pose_estimation": pose_result,
            "matches_parsed": match_objects[:10],  # Limit output
            "success": pose_result["success"]
        }
        
        print(json.dumps(result, indent=2))
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
