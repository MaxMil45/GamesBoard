// Edit the word list, team names, colours, emblems and classic grid counts below.
// Keep 25+ unique single words (1 to 14 letters each). Avoid copying third-party word lists.
globalThis.CodewordsData = (() => {
  const rows = 5;
  const cols = 5;
  const size = rows * cols; // 25 cards

  // Classic two-team key distribution: 9 for the starting team, 8 for the other, 7 neutral, 1 instant-loss.
  const classicCounts = {
    starter: 9,
    other: 8,
    neutral: 7,
    loss: 1,
  };

  // Optional cooperative mode (1 team): 9 agents to uncover within 9 turns while avoiding the 1 instant-loss card.
  const coopCounts = {
    team: 9,
    neutral: 15,
    loss: 1,
    maxTurns: 9,
  };

  // Original spy-briefing colour palette and geometric emblems for high TV readability and colour-blind clarity.
  const teams = [
    {
      id: 0,
      name: "Crimson",
      label: "Team 1",
      color: "#d6453d",
      dark: "#82201b",
      light: "#ffd2cc",
      ink: "#fff8f6",
      symbol: "◆",
    },
    {
      id: 1,
      name: "Cobalt",
      label: "Team 2",
      color: "#2b78dc",
      dark: "#164385",
      light: "#cce3ff",
      ink: "#f5faff",
      symbol: "▲",
    },
  ];

  const roles = {
    neutral: {
      name: "Bystander",
      short: "NEUTRAL",
      color: "#cbb893",
      dark: "#7a6848",
      light: "#f3e9d3",
      ink: "#231d15",
      symbol: "○",
    },
    loss: {
      name: "Blackout",
      short: "BLACKOUT",
      color: "#171a24",
      dark: "#090b10",
      accent: "#f0b443",
      danger: "#ff5c5c",
      ink: "#ffe9e6",
      symbol: "✕",
    },
  };

  // Built-in word library (preserves the original Codewords list and extends it with fresh tabletop words).
  const wordsText = `
    Apple Bank Forest Bridge Moon Ring Plate Glass Cloud Watch Light Horse Torch Lake Button Castle Lion Piano Board Bell Snow Gate Pipe Spring Plant Star Wind Tower Window Fan Robot Dragon Doctor Orange Ice School Space Shell Crown Storm Diamond Mouse Key Rock Boat Pilot Train Match Heart Cake Knight Gold Wave Fire Palm River Book Bird King Hospital Queen Ball Bear Spider Anchor Coral Desert Echo Garden Island Jacket Kettle Lantern Market Meadow Needle Ocean Pocket Rocket Saddle Theatre Velvet Zebra
    Airport Balloon Basket Beach Bee Bicycle Biscuit Blanket Bloom Bone Boot Bowl Brick Brush Camera Candle Carpet Cat Cave Chain Chair Cheese Cherry Chicken Chocolate Circle Clock Compass Cookie Cotton Crab Crane Crystal Cup Curtain Dance Dawn Deer Dinosaur Dog Dolphin Door Dream Drum Duck Dust Eagle Earth Egg Elephant Envelope Feather Ferry Field Fish Flag Flower Flute Fog Fork Fountain Fox Frog Fruit Ghost Giraffe Goat Goose Grass Guitar Hammer Hand Harbour Hat Hawk Hill Honey Horn House Ink Jungle Kite Ladder Lamp Leaf Lemon Letter Library Lighthouse Lock Magnet Mask Milk Mirror Monkey Mountain Music Night Nurse Nut Owl Paint Palace Panda Paper Park Peach Pearl Pen Penguin Pepper Petal Phone Picture Pine Pirate Pizza Plane Planet Plum Pond Pool Potato Prince Pumpkin Rabbit Rain Rainbow Road Roof Rose Sail Salt Sand Scarf Scissors Sea Seed Shark Sheep Ship Shoe Shop Silver Sky Snake Sock Spoon Square Stone Sun Sword Table Tiger Tomato Tree Turtle Umbrella Volcano Wall Water Wheel Whale Wing Wolf Wood Wool World
    Acorn Arrow Artist Atlas Bakery Barrel Bat Belt Bench Bolt Bottle Box Butterfly Cabin Camel Camp Captain Carrot Chef Chess Circus Clay Cliff Coast Comet Concert Copper Corn Cow Cushion Daisy Dock Donkey Engine Fairy Farm Fence Flame Flood Flour Football Frost Galaxy Globe Grain Helmet Hero Honeycomb Hotel Iron Jam Jewel Judge Kangaroo Keyboard Lily Lime Lobster Map Marble Maze Melon Microphone Mint Museum Necklace Nest Olive Orchard Otter Paddle Parrot Path Pear Pencil Pillow Pin Polar Post Puzzle Radio Railway Raven Reef Rope Ruby Salad Sandwich Scooter Shadow Shield Shirt Skate Slide Smoke Soap Solar Soup Stamp Station Steam Steel Stick Straw Stream Sugar Suitcase Swan Tea Tent Ticket Toast Tractor Tunnel Valley Violin Waterfall Web Woodworm Yacht
    Alley Amber Anvil Apron Arch Attic Autumn Badge Balcony Bamboo Banjo Barn Bay Beacon Beetle Berry Birch Blade Blizzard Blossom Boulders Brass Breeze Brook Bucket Buckle Bugle Bunker Buoy Cactus Canal Canary Canyon Cape Caramel Cargo Carpetbag Cedar Cellar Chalk Chariot Chime Cider Cinder Citadel Cloak Clover Cobble Cocoa Comettail Coralreef Cottage Crater Creek Cricket Croissant Crystalball Cupboard Current Cypress Dagger Dandelion Deck Delta Depot Dewdrop Opal Dial Dice Diner Dockyard Dome Domino Driftwood Dusk Easel Eclipse Elderberry Ember Emerald Estuary Falcon Featherpen Fern Fiddle Fig Finch Fjord Flannel Flask Flint Flock Fluteplayer Foam Foil Forge Fossil Foundry Frostbite Funnel Furnace Gable Galleon Garland Garnet Gazebo Geyser Glacier Glade Glasshouse Glider Gopher Gorge Granite Gravel Greenhouse Griddle Griffin Grotto Grove Gull Hammock Hangar Harvest Hatchery Haystack Hearth Heather Hedge Heron Hinge Hive Hollow Horizon Horseshoe Hummingbird Husk Igloo Indigo Inlet Ivory Ivy Jasper Jetty Jigsaw Journal Juniper Kayak Kelp Kennel Kernel Kettlebell Kiln Knapsack Lagoon Larder Lark Lasso Latch Laurel Lavender Ledger Leek Lens Leopard Lever Lichen Limestone Linden Locket Lodge Loft Loom Lotus Lute Lynx Magpie Mahogany Mallet Manor Manta Maple Marigold Marina Marmalade Marrow Marsh Mast Meadowlark Medallion Mesa Meteor Millstone Minnow Moat Monolith Monsoon Mooring Mosaic Moss Moth Mound Muffin Mulberry Mural Mushroom Mustang Nectar Nettle Newt Nib Nickel Nimbus Noodle Notch Nutmeg Oar Oasis Oatmeal Obsidian Ocelot Ochre Octagon Oilcan Onyx Opaline Orbit Organ Origami Osprey Outpost Oven Oxbow Oyster Padlock Pagoda Pail Palette Pancake Panpipe Pantry Papaya Parchment Parlor Parsley Pasture Patchwork Pavilion Pebble Pecan Pedal Pelicans Pendant Pendulum Peony Pergola Periscope Pewter Pheasant Picket Picnic Pier Pigeon Pillar Pincushion Pinecone Pinnacle Piston Pitcher Plaid Plank Platter Plaza Plume Plunger Pocketwatch Pod Podium Polka Pomegranate Pommel Pontoon Poplar Porch Porcupine Porpoise Portal Portico Portrait Possum Pothole Pottery Pouch Prairie Prawn Press Pretzel Prism Promenade Propeller Prospect Prow Prune Pudding Puddle Puffin Pulley Pulpit Puma Pumice Punchbowl Pup Puppet Quarry Quartz Quay Quicksand Quill Quilt Quince Quiver Radar Rafter Ragdoll Raisin Rampart Ranch Ranger Rapids Raspberry Ratchet Rattle Ravine Razor Reefknot Reel Refuge Regatta Relic Resort Ribbon Ridge Rifle Rigging Rim Ripple Rivet Roach Robin Rocker Rodent Rodeo Roller Roofline Rookery Root Rosette Rotor Roundabout Rowboat Rubble Rudder Ruffle Rug Ruler Rumble Runner Rush Rust Rutabaga
  `;

  return {
    rows,
    cols,
    size,
    classicCounts,
    coopCounts,
    teams,
    roles,
    wordsText,
  };
})();
