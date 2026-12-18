import unittest
from types import SimpleNamespace
from scan import recognize


class Voting(unittest.TestCase):
    def predict(self, text):
        return [SimpleNamespace(ocr=SimpleNamespace(text=text, confidence=[.95]))]

    def test_vote(self):
        self.assertEqual(recognize(["a-123"] * 3, self), "A123")
        for frames in [["ABC"] * 2, ["ABC"] * 3 + ["XYZ"], ["=BAD"] * 4]:
            with self.assertRaises(SystemExit):
                recognize(frames, self)
