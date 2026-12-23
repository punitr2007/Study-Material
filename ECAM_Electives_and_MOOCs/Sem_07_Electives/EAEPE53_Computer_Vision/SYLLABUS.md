# EAEPE53: Computer Vision

> **Unofficial study syllabus.** The units are rebuilt from the question papers in this folder and follow the course outcome (CO) numbers printed on them. Sub-topics are study guidance, not official wording. NSUT has not published an official ECAM syllabus for Semesters V to VIII. Check the current plan with your department.

| Item | Detail |
| :--- | :--- |
| Course code | EAEPE53 |
| Other codes | none seen |
| Semester | VII, B.Tech ECE (AI and ML), NSUT East Campus |
| Marks | Mid-sem 15 or 25 marks, end-sem 50 marks |

## Units and course outcomes

### Unit I (`CO1`): Human vs. Machine Vision, Radiometry & Image Enhancement
- Human Visual System (HVS) vs. Computer Vision pipeline.
- **Image Formation & Radiometry**: Single-camera perspective geometry, fundamental radiometric quantities (radiance, irradiance, BRDF).
- **Spatial Enhancement & Geometry**: Geometric 2D transformations, contrast stretching, log transformations, histogram equalization.

### Unit II (`CO2`): Image Transforms, Spatial Filtering & Segmentation
- **Image Transforms**: 2D Matrix representation ($N\times N \rightarrow N^2\times 1$ stacked vectors), 2D Fourier Transform, Discrete Cosine/Wavelet Transforms.
- **Filtering & Texture**: Linear vs. non-linear **Median Filter** properties, **Gabor Filters** for texture feature extraction.
- **Segmentation**: Thresholding ($f(x,y) \rightarrow g(x,y)$), Region-based segmentation (region growing/splitting/merging).

### Unit III (`CO3`): Feature Extraction, Edge/Corner Detection & Shape Representation
- **Edges, Lines & Keypoints**: **Canny Edge Detection** (including OpenCV interactive threshold trackbars), **Hough Transform** for line/circle detection, **Corner Point Detectors** (Harris/Shi-Tomasi), **SURF (Speeded-Up Robust Features)**, **Histogram of Oriented Gradients (HOG)**.
- **Object Boundary & Shape Descriptors**: **Fourier Descriptors**, Wavelet descriptors, **B-Spline Curves** for smooth contour representation.

### Unit IV (`CO4` / `CO5`): Pattern Classification, Biometric & Medical Vision
- **Pattern Recognition in Vision**: Linear Regression models, Statistical Classifiers & **Linear Discriminant Analysis (LDA)**.
- **Face & Facial Expression Recognition (FER)**: Face biometric pipelines, Facial Expression Parameter Models.
- **Medical Image Segmentation**: Domain challenges, Unsupervised clustering (**Hierarchical Agglomerative Clustering**, **Fuzzy C-Means Clustering**).

## Recommended books

Printed titles are standard texts for these topics; the library or a bookshop has them. Links go to free, legal copies.

- [R. Szeliski, Computer Vision: Algorithms and Applications, 2nd ed. Free](https://szeliski.org/Book/)
- R. C. Gonzalez, R. E. Woods, Digital Image Processing
- A. Kaehler, G. Bradski, Learning OpenCV 3
- [NPTEL course list (search the subject name)](https://nptel.ac.in/courses)
