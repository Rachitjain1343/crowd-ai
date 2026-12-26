from .zone_manager import zone


def counts(boxes, cfg):
    result = [0] * (cfg.rows * cfg.cols)
    for box in boxes:
        result[zone(box, cfg)] += 1
    return result
