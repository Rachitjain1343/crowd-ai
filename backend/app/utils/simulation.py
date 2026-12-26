import math
import random


def simulate(t):
    rng = random.Random(12)
    boxes = []
    for i in range(37 + int(10 * math.sin(t / 5))):
        x, y = rng.random(), rng.random()
        if i < 17:
            x, y = .37 + .26*x, .13 + .32*y
        x = .04 + .92*x + .025*math.sin(i+t/2)
        y = .12 + .85*y + .02*math.cos(i+t/2)
        boxes.append([x-.015, y-.085, x+.015, y, i+1])
    return boxes
