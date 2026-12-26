def zone(box, cfg):
    x, _, right, foot, _ = box
    col = min(cfg.cols - 1, max(0, int((x + right) * cfg.cols / 2)))
    row = min(cfg.rows - 1, max(0, int(foot * cfg.rows)))
    return row * cfg.cols + col
