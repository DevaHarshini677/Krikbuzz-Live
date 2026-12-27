from backend.app.services.scoring import (
    get_bucket,
    calculate_points,
    format_overs,
    run_rate
)


def test_buckets():
    assert get_bucket(0) == "0-5"
    assert get_bucket(5) == "0-5"
    assert get_bucket(6) == "6-10"
    assert get_bucket(10) == "6-10"
    assert get_bucket(11) == "11+"


def test_prediction_points():
    assert calculate_points("0-5", "0-5") == 10
    assert calculate_points("6-10", "11+") == 3
    assert calculate_points("0-5", "11+") == 0


def test_overs():
    assert format_overs(5) == "0.5"
    assert format_overs(6) == "1.0"
    assert format_overs(13) == "2.1"


def test_run_rate():
    assert run_rate(11, 5) == 13.2
    assert run_rate(0, 0) == 0.0
