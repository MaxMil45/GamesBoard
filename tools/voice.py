"""Records the narrator. Run it again after changing a line below or the rules in src/core/party.js.

The voice is Kokoro-82M (Apache 2.0), which runs on this computer. Nothing is sent anywhere and the game
itself only needs the finished files in src/voice. To set it up, in a folder of your choice:
    pip install kokoro-onnx soundfile
    download kokoro-v1.0.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx/releases
Then: python tools/voice.py <that folder> [voice] [output folder]
Other British voices: bf_isabella, bm_george, bm_fable. American: af_heart, af_bella.
"""
import sys
from pathlib import Path

import numpy as np
import soundfile
from kokoro_onnx import Kokoro

# Mafia. The voice never says a name or a role, because names are typed in on the night: the screen shows them.
# Each moment has a few versions, so a long game does not repeat itself. Keep the counts in src/core/voice.js the same.
STORY = {
    "roles": ["Good evening, everyone, and welcome to town. Have a quiet look at your secret role... and keep that face nice and straight.",
              "Have a look at your role. Whatever it says, try to look pleased."],
    "night": ["Night's falling, so off to sleep, everyone. Well... almost everyone. Make your choice, nice and quietly.",
              "It's getting late. The lights go out all over town, and everybody has a choice to make.",
              "The blinds are drawn. Make your choice, and keep your eyes on your own screen."],
    "hit": ["Good morning, everyone. Oh. Oh dear. I'm afraid somebody didn't wake up.",
            "Morning. I'm afraid we're one short today.",
            "The sun's up, but there's an empty chair at breakfast."],
    "safe": ["Good morning! And it really is a good one. The Mafia came calling, but the Doctor got there first.",
             "Everyone's accounted for. Someone had a very good Doctor last night."],
    "quiet": ["Good morning! Everyone's still here. What a lovely, quiet night.",
              "Well, how about that? Not a peep all night, and nobody's missing."],
    "day": ["So, who do you suspect? Talk it over, and point at someone. It's perfectly polite, just this once.",
            "Right then, let's hear it. Who's been acting a bit strange?",
            "Right. Who's got a convincing explanation for all this?"],
    "vote": ["Okay, it's time to vote. Who should leave town?",
             "Let's put it to a vote. We'll see what everyone's decided once you've all finished."],
    "out": ["The votes are in, and the town has decided. Off you go, I'm afraid.",
            "Well, that's settled. Time to pack your bags. No hard feelings!"],
    "outmafia": ["The votes are in... and you got one! That was the Mafia. Nicely done, everybody.",
                 "Would you believe it? You were right! One less Mafia to worry about."],
    "outtown": ["Oh dear. You've just sent away someone who wasn't in the Mafia.",
                "Ah. Well, this is awkward. They weren't in the Mafia at all."],
    "tied": ["It's a tie! So nobody's going anywhere. Not today, at least.",
             "A tie. Everyone gets to stay, including the person you were quite sure about."],
    "nobody": ["You've decided to send nobody away. Very kind of you. Let's hope it was wise."],
    "town": ["And that's it! The Mafia are gone, and the town can sleep safely again. Well played, everyone!"],
    "mafia": ["Oh, that's the end of it. The Mafia have taken over the town, and they were sitting right next to you the whole time."],
    "jester": ["Oh, you didn't! You've voted out the Jester, and that's exactly what they wanted. The Jester wins!"],
}
# How to play, told the way a friend would. The order is the order of the games on the shelf.
RULES = [
    ("codewords", "Okay, here's Codewords. There are twenty five words on the table, and some of them are secretly your team's agents. "
     "One person on each team is the clue-giver. Only they can see the key, on their phone. They say one word, and a number. "
     "So, ocean, two, means two of our words have something to do with the ocean. "
     "Everyone else talks it over and picks. You have to guess at least once, and you can have one more guess than the number. "
     "If the number is zero, or no limit, you can keep guessing for as long as you dare. "
     "Pick wrong, and your turn's over. And whatever you do, stay away from the Blackout card. Touch that one, and your team loses on the spot. "
     "Find all of your agents first, and you win!"),
    ("trivial-chase", "This is Trivial Chase, and it's a quiz show where everybody plays at once. Before each round, the screen tells you exactly what to do. "
     "In Quick Fire, answer the question as fast as you can. Get a few right in a row and the questions get harder, but they're worth more. "
     "In Snatch, grab the right answers off the board before anybody else does. Pick a wrong one, and you're out until the next board. "
     "In Top of the List, you might be looking for the oldest, or the one that made the most money. The nearer the top you get, the more you score. "
     "In Call the Topic, you take turns to choose, and your own topic is worth double. And in Stop, Thief, the fastest right answer gets to steal points from somebody else. "
     "What you're really after is gems. You need six of them. Your points will win you a few, and then it's the Gem Final. "
     "There's a gem for each topic, and only two answers to choose from. Get one wrong, and you're out until the next topic. The last one standing takes the gem. "
     "First to six gems wins the show."),
    ("oligopoly", "Welcome to Oligopoly. You start with fifteen hundred pounds, and the idea is to end up with everybody else's. "
     "Roll the dice and move round the board. If you land on a city that nobody owns, you can buy it, or put it up for auction, and then anyone can bid. "
     "If somebody does own it, well, you'll be paying them rent. Roll a double, and you get another go. "
     "The trick is to collect every city of one colour. That doubles the rent, and then you can build houses, and even a hotel. "
     "You can offer someone a trade whenever you like. And if you run short of money, mortgage a city or two. "
     "The last team with any money wins, or the richest, if you're playing a set number of rounds."),
    ("road-of-life", "This is The Road of Life, and whoever retires with the most money wins. "
     "First, a big decision. You can go to college, which means taking a loan, but you'll get better jobs. Or you can start work right away. "
     "Then you just spin the wheel and drive. Every time you pass a Pay Day, you collect your salary. "
     "Along the way you'll get married, buy a house, maybe have a few children, and pick up some surprises. "
     "At the end, we add it all up. Your cash, your house, and your children all count for you. Any loans count against you. "
     "So enjoy the drive, and spend wisely!"),
    ("risky-isles", "Time to take over the world. This is Risky Isles, and every turn has three parts. "
     "First, you get new armies. The more land you hold, the more you get, with a nice bonus if you own a whole continent. "
     "Next, you can attack your neighbours. You both roll dice, and the highest numbers are compared. If it's a tie, the defender wins. "
     "You can attack as many times as you like, or not at all. "
     "Finally, you may move some armies, once, through your own lands. "
     "If you've captured anything, you also get a card. Collect a set of three, and you can swap them for even more armies. "
     "Conquer everybody, or hold the most land when the rounds run out, and you've won."),
    ("guess-which", "Here's Guess Which. The other side has a mystery face, and you've got to work out who it is before they find yours. "
     "On your turn, ask any question with a yes or no answer. Something like, do they have a hat? Say it out loud, or type it in your own words. "
     "The other player answers yes or no. And yes, you do have to tell the truth. "
     "All the faces that don't fit will flip down, and you'll have fewer to choose from. "
     "When you think you know who it is, make a guess instead of asking. But be careful. If you're right, you win. If you're wrong, you lose."),
    ("battlefleet", "This is Battlefleet. You've got five ships to hide, so put them wherever you like, and don't let anyone see. "
     "Then you take turns to fire at a square on the other side's grid. A red peg is a hit, and a white one is a miss. "
     "If you get a hit, try the squares next to it, because the rest of that ship has to be close by. "
     "Want more noise? Switch on the special bombs before you start, and you each get a big blast, a torpedo and a sonar to use once. "
     "You'll be told when a ship goes down. Sink all five before they sink yours, and the sea is yours."),
    ("you-know", "This is You Know, and it's nice and simple. Get rid of all your cards before anybody else does. "
     "On your turn, play a card that matches the colour, the number, or the symbol on top of the pile. If you can't, draw one. "
     "Some cards skip the next player, turn the game around, or make somebody pick up more. Wild cards let you choose the colour. "
     "Now, this is the important part. When you're down to one card, press the You know button before the next player starts. "
     "If you forget, and somebody catches you, you'll be picking up two more."),
    ("mafia", "Welcome to Mafia. Everybody gets a secret role, and somebody here is up to no good. "
     "At night, everyone picks a name on their phone. The Mafia choose who won't wake up. The Doctor protects somebody. "
     "And the Detective finds out if one person is in the Mafia. "
     "In the morning, you'll see who's gone. Then you talk about it, accuse each other, and, yes, you're allowed to lie. "
     "After that, everybody votes, and whoever gets the most votes has to leave. If it's a tie, nobody goes. "
     "The town wins if you find all the Mafia. The Mafia win once there are as many of them as everybody else. Trust nobody!"),
]


def tidy(sound, rate):
    """Cut the silence at both ends and give every clip the same loudness."""
    loud = np.flatnonzero(np.abs(sound) > .01)
    sound = sound[max(0, loud[0] - rate // 50): loud[-1] + rate // 6]
    level = np.sqrt(np.mean(sound[np.abs(sound) > .02] ** 2))
    sound = sound * (.13 / level)
    return np.tanh(sound * 1.05) / 1.05 if np.abs(sound).max() > .95 else sound


def main():
    home, voice = Path(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else "bf_emma"
    out = Path(sys.argv[3]) if len(sys.argv) > 3 else Path(__file__).resolve().parent.parent / "src" / "voice"
    out.mkdir(parents=True, exist_ok=True)
    kokoro = Kokoro(str(home / "kokoro-v1.0.onnx"), str(home / "voices-v1.0.bin"))
    clips = {f"{name}-{i + 1}": text for name, texts in STORY.items() for i, text in enumerate(texts)}
    clips.update({f"rules-{name}": text for name, text in RULES})
    for name, text in clips.items():
        sound, rate = kokoro.create(text, voice=voice, speed=1.0, lang="en-gb" if voice[0] == "b" else "en-us")
        sound = tidy(sound, rate)
        soundfile.write(out / f"{name}.mp3", sound, rate, format="MP3", bitrate_mode="VARIABLE", compression_level=.6)
        print(f"{name}  {len(sound) / rate:.1f}s", flush=True)


if __name__ == "__main__":
    main()
