use crate::rng::Rng;
use serde::{Deserialize, Serialize};
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Estimate {
    pub n: usize,
    pub mean: f64,
    pub median: f64,
    pub sd: Option<f64>,
    pub min: f64,
    pub max: f64,
    pub bootstrap_95: Option<[f64; 2]>,
}
/// Resample independent seeds or complete within-seed differences, never agents or days.
pub fn estimate(sample: &[f64]) -> Option<Estimate> {
    let n = sample.len();
    if n == 0 {
        return None;
    }
    let mut x = sample.to_vec();
    x.sort_by(f64::total_cmp);
    let mean = x.iter().sum::<f64>() / n as f64;
    let sd = (n >= 2)
        .then(|| (x.iter().map(|v| (v - mean).powi(2)).sum::<f64>() / (n - 1) as f64).sqrt());
    let bootstrap_95 = (n >= 4).then(|| {
        let mut r = Rng(0x47454e45534953);
        let mut means: Vec<_> = (0..5000)
            .map(|_| (0..n).map(|_| x[r.index(n)]).sum::<f64>() / n as f64)
            .collect();
        means.sort_by(f64::total_cmp);
        [means[124], means[4874]]
    });
    Some(Estimate {
        n,
        mean,
        median: (x[(n - 1) / 2] + x[n / 2]) * 0.5,
        sd,
        min: x[0],
        max: x[n - 1],
        bootstrap_95,
    })
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn dispersion_and_censoring_of_small_samples() {
        assert!(estimate(&[]).is_none());
        let e = estimate(&[1., 2., 3.]).unwrap();
        assert_eq!(e.sd, Some(1.));
        assert!(e.bootstrap_95.is_none());
        let e = estimate(&[2., 2., 2., 2.]).unwrap();
        assert_eq!(e.bootstrap_95, Some([2., 2.]));
        assert_eq!(e.median, 2.);
    }
}
