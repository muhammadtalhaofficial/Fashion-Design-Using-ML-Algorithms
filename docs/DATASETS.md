# Dataset Registry

## 1. H&M Personalized Fashion Recommendations

Source: Kaggle competition
URL: https://www.kaggle.com/competitions/h-and-m-personalized-fashion-recommendations/data

Useful data:
- customers
- articles
- transactions

Potential experiments:
- recommendation
- purchase likelihood
- aggregated demand/sales

Important:
- The dataset is large; use a documented subset for a laptop MVP if necessary.
- Review the competition rules and license/terms before redistribution or commercial use.
- Do not invent labels; targets must be derived transparently from available interaction data and documented.

## 2. ModCloth / RentTheRunway clothing-fit data

Source: UCSD McAuley Lab public datasets
URL: https://mcauleylab.ucsd.edu/public_datasets/data/datasets.html

Potential use:
- fit classification
- size recommendation research

The exact fields and license/terms must be checked for the selected dataset before implementation.

## 3. Fashion Product Images Dataset

Source: Kaggle
URL: https://www.kaggle.com/datasets/paramaggarwal/fashion-product-images-dataset

Potential use:
- product category/attribute experiments
- structured product similarity

For the required traditional ML work, engineer suitable tabular/product attributes. Raw image understanding is outside the traditional-ML MVP.

## 4. Fashion-MNIST

Source: Zalando Research GitHub
URL: https://github.com/zalandoresearch/fashion-mnist

70,000 grayscale images across 10 clothing classes.

Use:
- optional classification benchmark
- demonstration dataset for image classification if desired

Do not use it as a physical fit or sales dataset.

## Dataset documentation checklist

For each selected dataset record:
- source organization/author
- URL
- license/terms
- download date
- row/feature counts
- feature definitions
- target definition
- missingness
- duplicates
- invalid values
- outlier policy
- preprocessing
- final subset
- citation
- known limitations
