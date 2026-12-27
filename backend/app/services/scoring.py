from ..models import Ball, Prediction


BUCKETS = ["0-5", "6-10", "11+"]


def get_bucket(runs):
    if runs <= 5:
        return "0-5"
    if runs <= 10:
        return "6-10"
    return "11+"


def calculate_points(predicted, actual):
    distance = abs(
        BUCKETS.index(predicted) - BUCKETS.index(actual)
    )

    if distance == 0:
        return 10
    if distance == 1:
        return 3
    return 0


def score_over(db, match_id, innings, over):
    balls = db.query(Ball).filter_by(
        match_id=match_id,
        innings=innings,
        over=over
    ).all()

    total = sum(b.runs + b.extras for b in balls)
    actual = get_bucket(total)

    predictions = db.query(Prediction).filter_by(
        match_id=match_id,
        innings=innings,
        over=over,
        scored=False
    ).all()

    for prediction in predictions:
        prediction.points = calculate_points(
            prediction.bucket, actual
        )
        prediction.scored = True

    return actual


def run_rate(runs, legal_balls):
    if legal_balls == 0:
        return 0.0

    return round(runs * 6 / legal_balls, 2)


def format_overs(legal_balls):
    return f"{legal_balls // 6}.{legal_balls % 6}"
