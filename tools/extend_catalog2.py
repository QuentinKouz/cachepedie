"""Vague 4 : nouveaux thèmes (séries, télévision, aviation, transports, art, informatique, nature, guerres, religions, mode)."""
import json
from pathlib import Path

SRC = Path(__file__).resolve().parent / "themes_source.json"
themes = json.loads(SRC.read_text(encoding="utf-8"))


def lines(s):
    return [x.strip() for x in s.strip().split("\n") if x.strip()]


NEW = {
    "series": ("Séries TV", "🍿", lines("""
Breaking Bad
Game of Thrones
Friends
Lost : Les Disparus
Dr House
Prison Break
The Walking Dead
Stranger Things
La Casa de papel
Narcos
Sherlock (série télévisée)
Dexter (série télévisée)
Les Soprano
The Wire : Sur écoute
Mad Men
Urgences (série télévisée)
X-Files : Aux frontières du réel
Buffy contre les vampires
Desperate Housewives
Grey's Anatomy
How I Met Your Mother
The Big Bang Theory
Scrubs
Les Experts
Dallas (série télévisée)
Starsky et Hutch
Columbo
Kaamelott
Plus belle la vie
Un gars, une fille
Les Revenants (série télévisée)
Engrenages
Dix pour cent
Le Bureau des légendes
Hero Corp
Fais pas ci, fais pas ça
Caméra Café
Julie Lescaut
Navarro (série télévisée)
Les Mystères de l'amour
Hélène et les Garçons
La Quatrième Dimension (série télévisée, 1959)
Star Trek
Doctor Who
Battlestar Galactica (série télévisée, 2003)
Fringe
Westworld
The Mandalorian
Vikings (série télévisée)
The Boys
Peaky Blinders
Black Mirror
Squid Game
Lupin (série télévisée)
Dark (série télévisée)
Euphoria (série télévisée, 2019)
Ozark
Better Call Saul
Orange Is the New Black
House of Cards (série télévisée)
Downton Abbey
Twin Peaks
Seinfeld
Malcolm (série télévisée)
Les Frères Scott
Gossip Girl
Pretty Little Liars
Riverdale
Teen Wolf (série télévisée, 2011)
Vampire Diaries
Smallville
Arrow (série télévisée)
Flash (série télévisée, 2014)
Supernatural (série télévisée)
Charmed (série télévisée)
Alias (série télévisée)
24 Heures chrono
Heroes
Monk (série télévisée)
Mentalist
Bones (série télévisée)
NCIS : Enquêtes spéciales
Esprits criminels
Person of Interest
Castle (série télévisée)
Les Feux de l'amour
Santa Barbara (série télévisée)
Rick et Morty
South Park
Les Griffin
Bref (série télévisée)
Scènes de ménages
Joséphine, ange gardien
Section de recherches
Candice Renoir
Capitaine Marleau
Les Petits Meurtres d'Agatha Christie
Un village français
Baron noir
Les Bracelets rouges
Friday Night Lights
Sex and the City
Glee
Modern Family
Parks and Recreation
The Office (série télévisée américaine)
Chernobyl (mini-série)
The Last of Us (série télévisée)
Succession (série télévisée)
The Witcher (série télévisée)
""")),
    "television": ("Télévision & radio", "📡", lines("""
Télévision
Radio
TF1
France 2
France 3
M6
Canal+
Arte
Euronews
BFM TV
CNN
BBC
Concours Eurovision de la chanson
France Inter
Europe 1
RTL (radio)
NRJ
Skyrock
Le Juste Prix
La Roue de la fortune (émission de télévision)
Questions pour un champion
Qui veut gagner des millions ?
Koh-Lanta
Star Academy
Loft Story
Secret Story
The Voice (émission de télévision)
Nouvelle Star
Fort Boyard (émission de télévision)
Intervilles
Des chiffres et des lettres
Thalassa
Les Guignols de l'info
Le Grand Journal
Taratata
Jeux sans frontières
Cauchemar en cuisine
Top Chef
MasterChef
Le Meilleur Pâtissier
L'amour est dans le pré
Danse avec les stars
Les 12 Coups de midi
N'oubliez pas les paroles !
Tout le monde veut prendre sa place
Burger Quiz
Zone interdite
Cash Investigation
Capital (émission de télévision)
Envoyé spécial
Thé ou café
Vivement dimanche
On n'est pas couché
Ça se discute
Le Petit Journal
Quotidien (émission de télévision)
Les Z'amours
Motus
Club Dorothée
Récré A2
Gulli
Cartoon Network
MTV
Netflix
Disney+
YouTube
Twitch
Audimat
Télévision numérique terrestre
Télécommande
Magnétoscope
Minitel
Téléshopping
Journal télévisé
Téléréalité
Sitcom
Feuilleton télévisé
Télénovela
Documentaire
Podcast
Station de radio
Radio France
France Culture
France Info
Europe 2
RMC
Fun Radio
Nostalgie (radio)
Pierre Bellemare
Jean-Pierre Foucault
Nagui
Karl Zéro
Thierry Ardisson
Michel Drucker
Patrick Sébastien
Cyril Hanouna
Stéphane Bern
Laurent Ruquier
Jacques Martin
Jean-Pierre Pernaut
Claire Chazal
Patrick Poivre d'Arvor
Anne-Sophie Lapix
""")),
    "aviation": ("Aviation", "✈️", lines("""
Avion
Aéroport
Hélicoptère
Montgolfière
Dirigeable
Planeur
Parachute
Aéronautique
Airbus A380
Boeing 747
Concorde (avion)
Airbus A320
Boeing 737
Supermarine Spitfire
Messerschmitt Bf 109
Mirage 2000
Dassault Rafale
General Dynamics F-16 Fighting Falcon
Lockheed SR-71 Blackbird
Boeing B-52 Stratofortress
Frères Wright
Louis Blériot
Clément Ader
Alberto Santos-Dumont
Charles Lindbergh
Amelia Earhart
Antoine de Saint-Exupéry
Jean Mermoz
Aéropostale
Air France
Lufthansa
British Airways
Emirates (compagnie aérienne)
Ryanair
EasyJet
Qantas
Boeing
Airbus
Dassault Aviation
Aéroport de Paris-Charles-de-Gaulle
Aéroport de Londres-Heathrow
Tour de contrôle
Boîte noire (aéronautique)
Pilote de ligne
Personnel navigant commercial
Turbulence (aéronautique)
Mur du son
Turboréacteur
Radar
Accident de Tenerife
Zeppelin
LZ 129 Hindenburg
Patrouille de France
Blue Angels
Drone
Avion de chasse
Avion de ligne
Bombardier (avion)
Aérodrome
Hydravion
Ultra-léger motorisé
Parapente
Deltaplane
Parachutisme
Hélice
Cockpit
Train d'atterrissage
Jet privé
Airbus A400M
Boeing 787 Dreamliner
Fokker Dr.I
Manfred von Richthofen
Escadrille Normandie-Niemen
Eurofighter Typhoon
Hawker Siddeley Harrier
Antonov An-225
Mirage III
Aérospatiale Gazelle
Piper J-3 Cub
Cessna 172
Airbus A350
Boeing 777
Lockheed F-117 Nighthawk
Northrop B-2 Spirit
Bataille d'Angleterre
Jacqueline Auriol
Hélène Boucher
Roland Garros (aviateur)
Henri Mignet
Jean-Pierre Blanchard
Frères Montgolfier
Ballon à gaz
Fusée Ariane
Brevet de pilote
Compagnie aérienne
Programme de fidélité
Escale
Duty free
Bagage
Contrôle aérien
""")),
    "transports": ("Transports", "🚆", lines("""
Train
Train à grande vitesse
Métro de Paris
Tramway
Autobus
Bicyclette
Automobile
Motocyclette
Scooter
Camion
Taxi
Ferrari
Porsche
Renault
Peugeot
Citroën
Tesla (automobile)
Ford T
Citroën 2 CV
Renault 4
Volkswagen Coccinelle
Mini (automobile)
Fiat 500
Bugatti
Aston Martin
Rolls-Royce
Harley-Davidson
Vespa
Locomotive à vapeur
Orient-Express
Transsibérien
Eurostar
Tunnel sous la Manche
Canal de Panama
Canal de Suez
Titanic
Paquebot
Porte-avions
Sous-marin
Voilier
Bateau
Ferry
Péniche
Gondole
Radeau
Kayak
Téléphérique
Funiculaire
Ascenseur
Escalator
Trottinette
Segway
Hyperloop
Train à sustentation magnétique
Autoroute
Feu de circulation
Permis de conduire
Code de la route
Péage
Essence (carburant)
Moteur à explosion
Moteur Diesel
Voiture électrique
Airbag
Ceinture de sécurité
Système de positionnement par satellites
Pneumatique
Rond-point
Gare du Nord (Paris)
Gare de Lyon
Grand Central Terminal
SNCF
RATP
Uber
Vélib'
Tour de France automobile
Camping-car
Caravane
Autocar
Fourgon
Tracteur
Bulldozer
Grue (appareil de levage)
Char (véhicule)
Calèche
Diligence
Charrette
Palanquin
Rickshaw
Tuk-tuk
Traîneau
Luge
Ski
Monocycle
Tandem (vélo)
Vélo à assistance électrique
Autoroute A6 (France)
Pont de Normandie
Viaduc de Millau
Tunnel du Mont-Blanc
""")),
    "art": ("Art & peinture", "🎨", lines("""
La Joconde
La Nuit étoilée
Les Tournesols
Le Cri
Guernica (tableau)
La Liberté guidant le peuple
Les Demoiselles d'Avignon
La Naissance de Vénus
Le Radeau de La Méduse
La Ronde de nuit
La Jeune Fille à la perle
Impression, soleil levant
Les Nymphéas
La Persistance de la mémoire
Les Ménines
Le Baiser (Klimt)
La Cène (Léonard de Vinci)
Le Penseur
David (Michel-Ange)
Vénus de Milo
Victoire de Samothrace
Léonard de Vinci
Michel-Ange
Raphaël (peintre)
Rembrandt
Johannes Vermeer
Vincent van Gogh
Claude Monet
Pierre-Auguste Renoir
Edgar Degas
Paul Cézanne
Paul Gauguin
Henri Matisse
Salvador Dalí
Impressionnisme
Cubisme
Surréalisme
Art nouveau
Art déco
Baroque
Pop art
Art contemporain
Street art
Graffiti
Fauvisme
Expressionnisme
Romantisme (arts)
Art abstrait
Dadaïsme
Musée d'Orsay
Centre Pompidou
Musée du Prado
Rijksmuseum
Metropolitan Museum of Art
Galerie des Offices
Sculpture
Peinture à l'huile
Aquarelle
Fresque
Mosaïque
Vitrail
Gravure
Lithographie
Photographie
Origami
Calligraphie
Poterie
Céramique
Tapisserie
Dentelle
Banksy
Andy Warhol
Frida Kahlo
Jackson Pollock
Auguste Rodin
Camille Claudel
Jean-Michel Basquiat
Yayoi Kusama
Gustave Courbet
Édouard Manet
Eugène Delacroix
Jacques-Louis David
Le Caravage
Titien
Francisco de Goya
Diego Vélasquez
Gustav Klimt
Edvard Munch
Marc Chagall
Joan Miró
René Magritte
Vassily Kandinsky
Piet Mondrian
Henri de Toulouse-Lautrec
Georges Seurat
Camille Pissarro
Berthe Morisot
Henri Rousseau
Amedeo Modigliani
Marcel Duchamp
Fontaine (Duchamp)
Autoportrait
Nature morte
Portrait
Paysage (genre pictural)
Chiaroscuro
Perspective (graphisme)
Pointillisme
Trompe-l'œil
Art rupestre
Grotte de Lascaux
""")),
    "informatique": ("Informatique & internet", "💻", lines("""
Internet
World Wide Web
Ordinateur
Souris (informatique)
Clavier (informatique)
Microprocesseur
Système d'exploitation
Microsoft Windows
Linux
MacOS
Android
IOS
Apple
Microsoft
Google
Facebook
Twitter
Instagram
WhatsApp
Wikipédia
Spotify
Intelligence artificielle
Apprentissage automatique
ChatGPT
Algorithme
Langage de programmation
Python (langage)
JavaScript
Java (langage)
C (langage)
HyperText Markup Language
Base de données
Informatique en nuage
Sécurité informatique
Virus informatique
Pare-feu (informatique)
Mot de passe
Chiffrement
Blockchain
Bitcoin
Cryptomonnaie
Smartphone
Tablette tactile
Wi-Fi
Bluetooth
Fibre optique
5G
Courrier électronique
Moteur de recherche
Navigateur web
Mozilla Firefox
Google Chrome
Réseau social
Programmation informatique
Logiciel libre
Alan Turing
Ada Lovelace
Bill Gates
Steve Jobs
Mark Zuckerberg
Linus Torvalds
Tim Berners-Lee
ARPANET
Mémoire vive
Disque dur
Carte graphique
Processeur
USB
Clé USB
Imprimante
Écran d'ordinateur
Disquette
CD-ROM
Octet
Bit
Système binaire
Pixel
Imprimante 3D
Réalité virtuelle
Robot
Centre de données
Mégadonnées
Hacker
Phishing
Spam
Cookie (informatique)
Émoji
Mème Internet
Google Maps
Excel
Microsoft Word
Photoshop
Paint
Minecraft
Raspberry Pi
Ordinateur portable
Apple II
IBM PC
Deep Blue
Intelligence artificielle générale
Réseau de neurones artificiels
Ordinateur quantique
Code QR
Code-barres
Carte à puce
Ligne d'abonné numérique
Hébergement web
Nom de domaine
Adresse IP
Téléchargement
Streaming
Cyberharcèlement
RGPD
""")),
    "nature": ("Nature & paysages", "🌿", lines("""
Forêt
Désert
Océan
Cours d'eau
Lac
Montagne
Glacier
Île
Plage
Récif corallien
Mangrove
Savane
Toundra
Taïga
Forêt tropicale
Amazonie
Sahara
Himalaya
Alpes
Pyrénées
Mont Blanc
Everest
Kilimandjaro
Mont Fuji
Vésuve
Etna
Parc national de Yellowstone
Grand Canyon
Chutes du Niagara
Chutes Victoria
Grande Barrière de corail
Lac Baïkal
Lac Léman
Loire
Seine
Rhône
Nil
Amazone
Mississippi
Danube
Rhin
Mer Méditerranée
Mer Morte
Océan Atlantique
Océan Pacifique
Océan Arctique
Désert de Gobi
Désert du Namib
Dune
Geyser
Source thermale
Grotte
Gouffre
Canyon
Falaise
Marée
Tsunami
Séisme
Éruption volcanique
Tornade
Ouragan
Orage
Foudre
Arc-en-ciel
Aurore polaire
Neige
Brouillard
Rosée
Climat
Réchauffement climatique
Biodiversité
Écosystème
Photosynthèse
Chêne
Hêtre
Sapin
Pin
Bouleau
Séquoia
Baobab
Bambou
Cactus
Palmier
Orchidée
Rose
Tulipe
Lavande
Tournesol
Champignon
Mousse
Fougère
Algue
Nénuphar
Lierre
Coquelicot
Marguerite
Pissenlit
Parc national
Réserve naturelle
Marais
Tourbière
Lagon
Atoll
Archipel
Fjord
Delta
Estuaire
Cascade
Rapides
Banquise
Iceberg
Permafrost
Steppe
Prairie
Garrigue
Maquis
Bocage
Dolomites
Mont Cervin
Mont Saint-Michel
Carrière
Sable
Argile
Granite
Calcaire
Marbre
""")),
    "guerres": ("Guerres & batailles", "⚔️", lines("""
Première Guerre mondiale
Seconde Guerre mondiale
Guerre de Cent Ans
Guerre de Sécession
Guerre de Trente Ans
Guerre froide
Guerre du Viêt Nam
Guerre de Corée
Guerre d'Algérie
Guerre du Golfe
Guerres napoléoniennes
Guerre de Troie
Guerres puniques
Guerres de Religion (France)
Croisades
Bataille de Verdun
Bataille de la Somme
Première bataille de la Marne
Bataille de Waterloo
Bataille d'Austerlitz
Bataille de Marignan
Bataille d'Azincourt
Bataille de Poitiers (732)
Bataille d'Hastings
Bataille de Stalingrad
Bataille de Normandie
Débarquement de Normandie
Bataille de Midway
Bataille de Trafalgar
Bataille de Salamine
Bataille de Marathon
Bataille des Thermopyles
Bataille de Gettysburg
Bataille de Koursk
Bataille de Diên Biên Phu
Bataille de Lépante
Bataille de Valmy
Bataille de Bouvines
Bataille de Rocroi
Bataille de Fontenoy
Bataille de Camerone
Bataille de Dunkerque
Bataille de Berlin
Bataille d'Okinawa
Bataille d'Iwo Jima
Bombardement de Dresde
Bombardements atomiques de Hiroshima et Nagasaki
Attaque de Pearl Harbor
Blitz
Blitzkrieg
Ligne Maginot
Mur de l'Atlantique
Armistice de 1918
Traité de Versailles (1919)
Résistance intérieure française
Appel du 18 Juin
Libération de Paris
Opération Overlord
Tranchée
Char de combat
Panzerkampfwagen VI Tiger
T-34
Arme nucléaire
Projet Manhattan
Épée
Arc (arme)
Arbalète
Catapulte
Trébuchet
Canon (arme)
Fusil
AK-47
Mitrailleuse
Grenade (arme)
Mine antipersonnel
Armure
Chevalier
Légion romaine
Phalange (Grèce antique)
Samouraï
Ninja
Mousquetaire
Hoplite
Janissaire
Cavalerie
Hussard
Légion étrangère
Organisation du traité de l'Atlantique nord
Guerre de Sept Ans
Guerre de Succession d'Espagne
Guerre franco-allemande de 1870
Guerre russo-japonaise
Guerre d'Indochine
Guerre des Six Jours
Guerre de Crimée
Guerre d'indépendance des États-Unis
Guerre des Boers
Bataille d'Alésia
Bataille de Cannes
Siège de Troie
Siège d'Orléans
Siège de Constantinople (1453)
Jeanne d'Arc
Napoléon Ier
Hannibal Barca
Alexandre le Grand
Jules César
Gengis Khan
Attila
Sun Tzu
Carl von Clausewitz
Philippe Pétain
Charles de Gaulle
Dwight D. Eisenhower
Winston Churchill
Erwin Rommel
Bernard Montgomery
Georgy Joukov
Douglas MacArthur
""")),
    "religions": ("Religions & croyances", "🕊️", lines("""
Christianisme
Islam
Judaïsme
Bouddhisme
Hindouisme
Sikhisme
Shintoïsme
Taoïsme
Confucianisme
Catholicisme
Protestantisme
Orthodoxie
Pape
Vatican
Bible
Coran
Torah
Talmud
Jésus de Nazareth
Mahomet
Moïse
Abraham
Siddhartha Gautama
Pâques
Ramadan
Hanoucca
Divali
Pentecôte
Carême
La Mecque
Jérusalem
Médine
Lourdes
Chemins de Saint-Jacques-de-Compostelle
Église (édifice)
Mosquée
Synagogue
Moine
Religieuse (catholicisme)
Prêtre
Imam
Rabbin
Évangile
Apôtre
Ange
Diable
Enfer
Paradis
Purgatoire
Résurrection
Baptême
Communion
Croix
Étoile de David
Mandala
Yoga
Méditation
Karma
Réincarnation
Nirvana
Dalaï-lama
Mère Teresa
François d'Assise
Martin Luther
Jean Calvin
Inquisition
Franc-maçonnerie
Mormonisme
Témoins de Jéhovah
Scientologie
Animisme
Chamanisme
Druide
Laïcité
Athéisme
Agnosticisme
Shabbat
Kippa
Hajj
Pèlerinage
Reliques
Saint
Martyr
Missionnaire
Croisade
Schisme
Réforme protestante
Concile
Conclave
Basilique Saint-Pierre de Rome
Chapelle Sixtine
Cathédrale Notre-Dame de Paris
Temple d'Or d'Amritsar
Kaaba
Mur des Lamentations
Mont Athos
Ganesh
Vishnou
Shiva
Krishna
Rama
Bouddha Gautama
Zen
Tibet
Vaudou
Candomblé
Mythe de la création
Prophète
Messie
Apocalypse
Dix commandements
Pater
Rosaire
Chapelet
Bénitier
Goupillon
""")),
    "mode": ("Mode & beauté", "👗", lines("""
Mode (habillement)
Haute couture
Prêt-à-porter
Coco Chanel
Christian Dior
Yves Saint Laurent
Louis Vuitton (marque)
Hermès (entreprise)
Gucci
Prada
Chanel (entreprise)
Versace
Giorgio Armani
Jean Paul Gaultier
Karl Lagerfeld
Pierre Cardin
Lacoste
Jean (vêtement)
T-shirt
Chemise (vêtement)
Cravate
Costume (vêtement)
Smoking (vêtement)
Robe
Jupe
Minijupe
Pantalon
Short
Bikini
Maillot de bain
Soutien-gorge
Collant
Chaussette
Chaussure
Basket (chaussure)
Escarpin
Botte
Sandale
Talon aiguille
Sac à main
Foulard
Écharpe
Béret
Chapeau
Casquette
Bonnet
Lunettes de soleil
Montre
Bijou
Perle
Parfum
Eau de Cologne
Maquillage
Rouge à lèvres
Vernis à ongles
Coiffure
Barbe
Moustache
Tatouage
Piercing
Défilé de mode
Mannequin (métier)
Semaine de la mode
Kimono
Sari
Kilt
Poncho
Soie
Coton
Laine
Cuir
Fourrure
Velours
Tweed
Cachemire (étoffe)
Denim
Lin
Nylon
Couture
Tricot
Broderie
Bouton (couture)
Fermeture à glissière
Épingle à nourrice
Dé à coudre
Machine à coudre
Tailleur (vêtement)
Imperméable
Trench-coat
Blouson aviateur
Perfecto
Pull-over
Cardigan
Salopette
Combinaison (vêtement)
Gilet
Manteau
Doudoune
Parka
Cape (vêtement)
Bretelles
Ceinture (vêtement)
Gant
Lingerie
Pyjama
Peignoir
Uniforme
Blouse
Tablier
Toge
Tunique
Crinoline
Corset
Perruque
Chignon
Coupe afro
Mohawk (coiffure)
Rasoir
Savon
Shampooing
Crème hydratante
Déodorant
Dentifrice
Brosse à dents
Spa
Massage
Manucure
Coiffeur
Barbier
""")),
}
for key, (label, emoji, titles) in NEW.items():
    seen, uniq = set(), []
    for t in titles:
        if t not in seen:
            seen.add(t); uniq.append(t)
    themes[key] = {"label": label, "emoji": emoji, "articles": uniq}
    print(key, len(uniq))
SRC.write_text(json.dumps(themes, ensure_ascii=False, indent=1), encoding="utf-8")
print("total thèmes", len(themes), "articles", sum(len(t["articles"]) for t in themes.values()))
