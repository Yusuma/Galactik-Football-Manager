// ======================================================================
// NOMS DES JOUEURS SELON LEUR PLANÈTE (1.51.4.3)
// ======================================================================
// Chaque planète a une langue du monde réel : les joueurs inventés par le jeu (effectifs de départ,
// agents libres, marché, centre de formation, jeunes qui remplacent les retraités…) reçoivent un prénom
// et un nom de cette langue. Environ un nom sur cinq est légèrement transformé pour garder une touche
// de science-fiction (« Brandtz », « Kessmar »…).
// Les personnages de l'animé (marqueur c: 1, liste C de app.js) gardent toujours leur nom.
// Le genre est tiré d'abord, puis le prénom : masculin (m), féminin (f) ou neutre (n, pour les deux).
// Il est enregistré sur le joueur (p.g_) pour choisir le bon portrait, même avec un prénom neutre.
//
// NOTE POUR LE PORTAGE UNREAL : dans le jeu web, les joueurs des parties déjà commencées gardent leur
// ancien nom (aucun renommage des sauvegardes). Dans la version Unreal, aucune sauvegarde n'existe :
// appliquer cette règle à TOUS les joueurs non canon dès la création de la partie, sans reprendre
// l'ancienne liste commune (Kael, Nyra, Voss, Korr…).
window.NOM_LG = {
  // Ombra — allemand
  de: {
    m: 'Lukas Jonas Felix Maximilian Leon Paul Elias Finn Moritz Niklas Tobias Julian Fabian Dominik Matthias Stefan Kilian Konrad Anton Emil Jannik Lennart Florian Henrik Kurt Wolfgang Ulrich Dietrich Xaver Volker',
    f: 'Hanna Lena Marie Sophie Johanna Greta Clara Ida Frieda Mila Lotte Anneliese Katrin Sabine Heike Ursula Mareike Svenja Liesel Brunhild Wiebke Elke Gesine Theda Ilse',
    n: 'Kim Toni Luca Sascha Robin Kai',
    l: 'Brandt Schäfer Wagner Becker Hoffmann Keller Krüger Vogel Lehmann Zimmermann Richter Neumann Schwarz Braun Hartmann Kessler Lorenz Seidel Fuchs Winkler Vogt Albrecht Sturm Eisenhardt Dunkelberg Brandtz Kessmar Nachtweih Schattner Volkhardt Grauwolf Steinhauer Morgenroth Falkner Reinholt Wernitz',
  },
  // Archipel Xenon — portugais du Brésil
  ptbr: {
    m: 'João Pedro Lucas Gabriel Rafael Matheus Gustavo Thiago Bruno Felipe Diego Caio Vinícius Leandro Rodrigo Otávio Henrique Davi Samuel Renato Wesley Anderson Cauã Enzo Murilo Ítalo Edson Cleber Jadson Rivaldo',
    f: 'Ana Beatriz Larissa Camila Fernanda Juliana Mariana Letícia Gabriela Isabela Luana Raíssa Taís Bianca Yasmin Thaís Débora Jéssica Lívia Natália Aline Priscila Iara Jaciara Moema',
    n: 'Alex Dani Juca Cris Rafa Darci',
    l: 'Silva Santos Oliveira Souza Lima Pereira Costa Ferreira Rodrigues Almeida Nascimento Carvalho Araújo Ribeiro Barbosa Rocha Teixeira Moreira Cavalcanti Monteiro Batista Freitas Correia Pinheiro Vasconcelos Damasceno Xavierra Marézio Lagunar Coralina Tavaresh Brisamar Oceanildo Macedo Siqueira Bragança',
  },
  // Xzion — anglais des États-Unis
  us: {
    m: 'Jackson Mason Liam Ethan Caleb Tyler Brandon Austin Hunter Logan Cody Dylan Wyatt Garrett Colton Brady Chase Trent Dalton Jared Derek Bryce Grant Wesley Travis Clint Dwayne Marcus Elijah Landon',
    f: 'Madison Ashley Brittany Kayla Savannah Brooke Hailey Kelsey Shelby Paige Courtney Chelsea Megan Lindsey Autumn Harper Peyton Aubrey Kennedy Skylar Destiny Amber Heather Raelynn Jolene',
    n: 'Jordan Taylor Morgan Casey Riley Avery',
    l: 'Johnson Miller Davis Wilson Anderson Thompson Harris Clark Lewis Walker Young Allen Wright Scott Baker Carter Mitchell Parker Collins Morgan Cooper Reed Bailey Hayes Bennett Brooks Fletcher Sawyer Stormwell Bolton Voltman Thunderly Sparkman Lightfield Hawthorne Calloway',
  },
  // Paradisia — français
  fr: {
    m: 'Louis Hugo Arthur Jules Gabriel Raphaël Léo Adam Victor Mathis Antoine Théo Baptiste Clément Maxime Romain Bastien Florian Gaspard Aurélien Thibault Octave Eliott Valentin Lucien Armand Céleste Aymeric Benoît Gauthier',
    f: 'Louise Jade Emma Chloé Léa Manon Juliette Inès Agathe Margaux Clémence Léonie Mathilde Apolline Héloïse Rose Capucine Solène Bérénice Éléonore Ambre Pauline Albane Gwendoline Séraphine',
    n: 'Camille Dominique Claude Sacha Alix Maxence',
    l: 'Martin Bernard Dubois Durand Lefebvre Moreau Laurent Simon Michel Garnier Rousseau Fontaine Chevalier Mercier Blanchard Lambert Faure Bonnet Girard Roussel Delaunay Beaumont Clairval Lumière Delacroix Aubrac Céleste Paradiel Azurine Belvédère Sérénac Montclair Vauclair Hautrive Lavallée Saint-Aubin',
  },
  // Akillian — norvégien et suédois
  no: {
    m: 'Erik Lars Magnus Henrik Sander Jonas Anders Olav Bjørn Sindre Eirik Torstein Gunnar Leif Håkon Sven Nils Fredrik Axel Viktor Ivar Ragnar Odd Knut Arne Stig Halvard Elling Torvald Ingvar',
    f: 'Ingrid Astrid Sigrid Freya Solveig Linnea Maja Elsa Ebba Saga Tuva Ylva Hedda Signe Thea Karin Liv Ronja Agnes Ragnhild Synnøve Embla Idun Vilde Siri',
    n: 'Kim Robin Mika Eli Alva Noa',
    l: 'Hansen Johansen Olsen Larsen Andersen Nilsson Lindqvist Berg Haugen Dahl Lund Strand Bakken Nygaard Solberg Holm Eriksson Lindgren Sundberg Ekström Fjeld Isaksen Frostad Snøvik Isberg Kaldheim Vinterlund Nordqvist Hvitfeldt Snøfjell Iskander Kristalsen Bremnes Torvik Aasen Fjellberg',
  },
  // Technoïd — japonais (planète neutre : prénoms neutres surtout)
  ja: {
    m: 'Haruto Sota Yuto Ren Kaito Riku Daiki Takumi Kenta Shota Ryota Kazuki Hayato Takeshi Kenji Hiroshi Daisuke Yusuke Kota Itsuki',
    f: 'Sakura Yui Hina Aoi Mio Rin Mei Saki Yuna Haruka Ayaka Nanami Misaki Kaede Emi Yuki Hana Koharu Akane Natsumi',
    n: 'Hikaru Makoto Akira Kaoru Haru Nao Jun Sora Tsubasa Ren Michiru Chihiro Masumi Shinobu Yuu Aki Kei Rei Satsuki Hiromi',
    l: 'Sato Suzuki Takahashi Tanaka Watanabe Ito Yamamoto Nakamura Kobayashi Kato Yoshida Yamada Sasaki Matsumoto Inoue Kimura Hayashi Shimizu Mori Abe Ikeda Hashimoto Ishikawa Ogawa Fujita Okada Goto Hasegawa Kondo Murata Denkō Kikaida Tetsuyama Robota Hagane Kurogane',
  },
  // Wamba Prime — swahili (Afrique de l'Est)
  sw: {
    m: 'Baraka Juma Jabari Kamau Omari Rashidi Hamisi Kito Mosi Simba Tumaini Zuberi Bakari Chege Faraji Imani Kibwe Makena Mwangi Ochieng Otieno Sefu Shaka Tau Uhuru Waweru Kiprono Mutua Njoroge Abasi',
    f: 'Amani Neema Zawadi Aisha Halima Nia Imara Zuri Asha Malaika Rehema Subira Wanjiru Nyokabi Akinyi Achieng Mwanaisha Saida Shani Tatu Ayo Kesi Nafula Wambui Furaha',
    n: 'Bahati Jaha Penda Sanaa Kasi Mosi',
    l: 'Mwangi Otieno Kamau Wanjiku Njoroge Kariuki Ochieng Mutua Kiprop Kibet Omondi Onyango Wekesa Mbugua Ndungu Kimani Achieng Odhiambo Mwakilema Shirima Massawe Mollel Lyimo Kisanga Mrema Swai Juma Hamisi Simbawe Wambamoto Ngomari Kilimanjo Savanni Mbaroko Tembozi Jabaru',
  },
  // Unadar — russe (planète féminine)
  ru: {
    m: 'Ivan Dmitri Alexei Sergei Mikhail Nikolai Pavel Andrei Yuri Viktor Oleg Boris Igor Konstantin Fyodor Grigori Arkady Lev Timofei Vadim',
    f: 'Anastasia Natalia Olga Tatiana Svetlana Irina Ekaterina Yelena Daria Ksenia Polina Valeria Alina Vera Nadezhda Lyudmila Galina Marina Oksana Sofia Varvara Zlata Alyona Yaroslava Kira Milana Arina Vasilisa Larisa Raisa',
    n: 'Sasha Zhenya Valya Shura Slava Nika',
    l: 'Ivanova Petrova Smirnova Volkova Sokolova Kuznetsova Popova Lebedeva Kozlova Novikova Morozova Pavlova Orlova Fyodorova Belova Zaitseva Vinogradova Romanova Egorova Medvedeva Karpova Frolova Nikitina Gromova Zharova Kalinina Vulkanova Lavrova Magmova Pylayeva Stalnova Ognyova Kuznetsk Ugolyova Granitsa Bronnikova',
  },
  // Cyclopia — grec (planète masculine)
  el: {
    m: 'Nikos Giorgos Dimitris Kostas Yannis Christos Panagiotis Vasilis Thanasis Stavros Spyros Manolis Petros Alexandros Theodoros Michalis Lefteris Apostolos Iraklis Achilleas Odysseas Leonidas Aristidis Stelios Kyriakos Evangelos Sotiris Pavlos Fotis Polyfimos',
    f: 'Eleni Maria Katerina Sofia Ioanna Dimitra Georgia Anna Despina Eirini Athina Chrysa Vasiliki Zoe Kalliopi',
    n: 'Ariadne Dafni Iasonas Theo Nikitas Danae',
    l: 'Papadopoulos Georgiou Dimitriou Nikolaidis Konstantinou Ioannou Vlachos Angelopoulos Karagiannis Oikonomou Pappas Makris Alexiou Antoniou Christodoulou Galanis Kyriakou Stavrou Zervas Lambrou Mavros Tsakalos Petridis Kanellos Sarris Katsaros Kyklopidis Monophthalmos Orofilakas Polymaxos Lithoxoos Akrokeros Argyropoulos Megalos Kolossidis Titanakis',
  },
  // Lyrrhia — italien
  it: {
    m: 'Lorenzo Matteo Alessandro Leonardo Francesco Riccardo Tommaso Gabriele Edoardo Federico Giacomo Pietro Marco Luca Davide Simone Stefano Fabrizio Massimo Vittorio Dario Ottavio Enzo Bruno Carlo Raffaele Salvatore Giuseppe Arturo Fiorenzo',
    f: 'Sofia Giulia Aurora Alice Ginevra Beatrice Chiara Martina Francesca Elena Bianca Ludovica Vittoria Gaia Arianna Serena Paola Ilaria Federica Carlotta Viola Allegra Fiamma Ottavia Rosalba',
    n: 'Andrea Celeste Fiore Simone Gioia Amabile',
    l: 'Rossi Russo Ferrari Esposito Bianchi Romano Colombo Ricci Marino Greco Bruno Gallo Conti De Luca Mancini Costa Giordano Rizzo Lombardi Moretti Barbieri Fontana Santoro Mariani Caruso Ferraro Cantarelli Armonia Melodini Sinfonetti Cadenzi Trilloni Vibranti Liuteri Corali Arpini',
  },
  // Vega — espagnol d'Espagne
  es: {
    m: 'Hugo Martín Pablo Daniel Alejandro Javier Sergio Álvaro Adrián Diego Mario Iván Rubén Gonzalo Íñigo Raúl Jaime Marcos Andrés Fernando Joaquín Ignacio Rodrigo Unai Aitor Borja Íker Santiago Guillermo Emilio',
    f: 'Lucía Martina Paula Carmen Sara Alba Julia Noa Elena Marta Irene Claudia Laura Cristina Nerea Ainhoa Lorena Rocío Pilar Inés Blanca Estrella Esperanza Macarena Itziar',
    n: 'Ariel Reyes Cruz Paz Guadalupe Trini',
    l: 'García Fernández González Rodríguez López Martínez Sánchez Pérez Gómez Ruiz Díaz Hernández Moreno Muñoz Álvarez Romero Navarro Torres Domínguez Gil Vázquez Serrano Ramos Blanco Molina Ortega Delgado Castro Estrellano Cometa Vegazul Lucero Astrillo Fugaral Cielosanto Nebulero',
  },
  // Sahélis — arabe (Maghreb)
  ar: {
    m: 'Youssef Mehdi Karim Amine Rachid Samir Nabil Hamza Ilyes Bilal Anis Ayoub Walid Tarik Sofiane Riad Adel Farid Khalil Nassim Zakaria Idriss Omar Malik Yacine Hakim Mounir Badr Saïd Ziyad',
    f: 'Yasmine Nour Leïla Amira Salma Lina Inès Meriem Sanaa Houda Rania Imane Fatima Zineb Khadija Samira Dounia Malika Nadia Soraya Assia Nawel Djamila Zohra Aïcha',
    n: 'Nour Sabah Iman Rida Safi Hilal',
    l: 'Benali Haddad Mansouri Bouzid Cherif Belkacem Ziani Brahimi Amrani Saidi Belhadj Hamdi Toumi Lahlou Bennani Tazi Alaoui Idrissi Kaddour Mebarki Ouali Rahmani Slimani Bouaziz Zerrouki Khelifi Sahraoui Dunari Oasimi Mirazi Ramlani Sablouni Qamari Najmi Sirocco Hadjar',
  },
  // Hélion — hindi (Inde)
  hi: {
    m: 'Aarav Vihaan Arjun Aditya Rohan Kabir Vivaan Ishaan Rahul Vikram Siddharth Karan Nikhil Raj Amit Sanjay Pranav Dev Harsh Yash Ravi Suraj Anand Manish Kunal Tarun Varun Abhinav Dhruv Surya',
    f: 'Ananya Aadhya Diya Isha Priya Kavya Meera Saanvi Riya Pooja Neha Shreya Anjali Aisha Lakshmi Radha Sita Tara Nisha Divya Pallavi Sunita Gauri Malini Aditi',
    n: 'Kiran Jyoti Sunny Ravi Kamal Akash',
    l: 'Sharma Verma Gupta Singh Kumar Patel Reddy Nair Iyer Mehta Joshi Rao Das Chopra Kapoor Malhotra Bose Mishra Pandey Agarwal Saxena Banerjee Chatterjee Desai Kulkarni Thakur Bhatt Sinha Suryavanshi Tejaswi Prakashan Ravindra Agnihotri Jyotirmay Ujjwal Dinakar',
  },
  // Kéthros — turc
  tr: {
    m: 'Emir Yusuf Mehmet Ahmet Mustafa Ali Burak Emre Can Kerem Murat Hakan Serkan Oğuz Arda Barış Cem Deniz Efe Kaan Ozan Selim Tolga Umut Volkan Yiğit Batuhan Ömer Taner Alp',
    f: 'Zeynep Elif Defne Ecem Ayşe Fatma Merve Esra Büşra Selin Ceren Gizem Derya Sibel Aslı Nazlı Pınar Ebru Melis Duygu Sevgi Damla Hilal İrem Nehir',
    n: 'Deniz Umut Evren Ozan Aydın Bilge',
    l: 'Yılmaz Kaya Demir Şahin Çelik Yıldız Yıldırım Öztürk Aydın Özdemir Arslan Doğan Kılıç Aslan Çetin Kara Koç Kurt Özkan Şimşek Polat Korkmaz Erdoğan Güneş Tekin Aksoy Dağlı Taşdemir Kayalı Granitoğlu Dağtekin Demirkaya Kayaoğlu Taşkıran Tepeli Devoğlu',
  },
  // Kaldor — polonais
  pl: {
    m: 'Jakub Kacper Szymon Filip Mateusz Bartosz Wojciech Piotr Tomasz Michał Krzysztof Paweł Łukasz Marcin Dawid Kamil Grzegorz Adrian Igor Wiktor Damian Przemysław Sebastian Rafał Bogdan Zbigniew Mirosław Stanisław Kazimierz Ignacy',
    f: 'Zuzanna Julia Maja Hanna Zofia Lena Alicja Oliwia Natalia Wiktoria Agnieszka Katarzyna Magdalena Małgorzata Joanna Aleksandra Weronika Kinga Dorota Ewa Halina Jadwiga Bożena Danuta Grażyna',
    n: 'Ola Kuba Alex Sasza Nikola Gosia',
    l: 'Nowak Kowalski Wiśniewski Wójcik Kowalczyk Kamiński Lewandowski Zieliński Szymański Woźniak Dąbrowski Kozłowski Jankowski Mazur Kwiatkowski Krawczyk Piotrowski Grabowski Pawłowski Michalski Nowicki Zając Król Wróbel Wieczorek Jabłoński Wirowski Burzyński Wichrowski Spiralski Kaldorek Trąbiński Zawieja Huraganski Wietrzyk Tornadek',
  },
  // Hektonïa — coréen (planète féminine)
  ko: {
    m: 'Minjun Seojun Dohyun Jiho Junwoo Hyunwoo Taeyang Jinwoo Sungmin Donghyun',
    f: 'Seoyeon Jiwoo Hayoon Seoyun Minseo Jiyoo Chaewon Subin Yuna Eunji Soyeon Hyejin Dahyun Nayeon Yerin Sohee Jisoo Minji Haeun Yejin Bora Eunbi Sena Hana Arin Somi Yujin Sumin Jieun Gaeun',
    n: 'Jiwon Hyun Yoon Haneul Sol Bit',
    l: 'Kim Lee Park Choi Jung Kang Cho Yoon Jang Lim Han Oh Seo Shin Kwon Hwang Ahn Song Jeon Hong Yoo Ko Moon Yang Son Bae Baek Heo Nam Noh Jeonryu Bitna Pado Mulbit Sunbeam Hekto',
  },
  // Ysolde — irlandais (gaélique)
  ga: {
    m: 'Seán Ciarán Oisín Cian Darragh Tadhg Fionn Eoin Cathal Pádraig Conor Ronan Niall Diarmuid Colm Donal Fergal Lorcan Ruairí Senan Odhrán Cormac Brendan Declan Kieran Lochlann Breandán Fiachra Ultan Torin',
    f: 'Aoife Saoirse Niamh Caoimhe Ciara Siobhán Róisín Éabha Clodagh Gráinne Orla Sinéad Muireann Aisling Fionnuala Bláthnaid Clíona Deirdre Méabh Nuala Órlaith Sadhbh Ailbhe Isolde Eithne',
    n: 'Ríona Ash Ryan Shea Quinn Rowan',
    l: 'Murphy Kelly O’Sullivan Walsh O’Brien Byrne Ryan O’Connor O’Neill Reilly Doyle McCarthy Gallagher Doherty Kennedy Lynch Murray Quinn Moore McLoughlin Carroll Connolly Daly Brennan Fitzgerald Nolan Ó Briain Mac Giolla Brumachan Ceothánach O’Mistral Ní Néill Mac Ceo Ó Fearghail Ó Tuathail Mac Aodha',
  },
};
// Planète → langue. Les Pirates mélangent toutes les langues (voir nomGen).
window.NOM_PL = {
  Ombra: 'de',
  'Archipel Xenon': 'ptbr',
  Xzion: 'us',
  Paradisia: 'fr',
  Akillian: 'no',
  Technoïd: 'ja',
  'Wamba Prime': 'sw',
  Unadar: 'ru',
  Cyclopia: 'el',
  Lyrrhia: 'it',
  Vega: 'es',
  Sahélis: 'ar',
  Hélion: 'hi',
  Kéthros: 'tr',
  Kaldor: 'pl',
  Hektonïa: 'ko',
  Ysolde: 'ga',
};
(() => {
  const L = window.NOM_LG;
  Object.keys(L).forEach((k) => ['m', 'f', 'n', 'l'].forEach((x) => (L[k][x] = L[k][x].split(' '))));
  // Noms de famille composés (« Ó Briain », « De Luca », « Mac Giolla »…) : réassemblés.
  Object.keys(L).forEach((k) => {
    const o = [];
    L[k].l.forEach((w) => {
      if (o.length && /^(Ó|Mac|Ní|De|Saint-|O’)$/.test(o[o.length - 1])) o[o.length - 1] += ' ' + w;
      else o.push(w);
    });
    L[k].l = o.filter((w) => !/^(Ó|Mac|Ní|De)$/.test(w));
  });
})();
// Invente un nom pour un joueur d'une planète. U : noms déjà pris (Set). r : hasard (Math.random par défaut).
// Renvoie { n: 'Prénom Nom', g: 'M' | 'F' }.
window.nomGen = function (pl, U, r) {
  r = r || Math.random;
  const keys = Object.keys(window.NOM_LG);
  let k = window.NOM_PL[pl];
  // Genre selon la planète : Cyclopia masculine, Unadar et Hektonïa féminines, Technoïd neutre.
  const g =
    pl == 'Cyclopia' ? 'M' : pl == 'Unadar' || pl == 'Hektonïa' ? 'F' : pl == 'Technoïd' ? (r() < 0.5 ? 'F' : 'M') : r() < 0.35 ? 'F' : 'M';
  let n,
    t = 0;
  do {
    const lk = k || keys[(r() * keys.length) | 0], // Pirates et planètes inconnues : une langue au hasard
      lg = window.NOM_LG[lk],
      neutral = pl == 'Technoïd' ? r() < 0.7 : r() < (g == 'F' ? 0.18 : 0.06),
      F = neutral ? lg.n : g == 'F' ? lg.f : lg.m;
    let ln = lg.l[(r() * lg.l.length) | 0];
    // Polonais : les noms en -ski / -cki prennent la forme féminine -ska / -cka pour une joueuse.
    if (lk == 'pl' && g == 'F') ln = ln.replace(/(sk|ck|dzk)i$/, '$1a');
    n = F[(r() * F.length) | 0] + ' ' + ln;
  } while (U && U.has(n) && t++ < 80);
  if (U) U.add(n);
  return { n, g };
};
// Renomme un joueur inventé d'après sa planète d'origine (p.og : club ou planète). Jamais un personnage canon.
window.nomSet = function (p, U, r, pl) {
  if (!p || p.c) return p;
  const pla = pl || (typeof planet == 'function' ? planet(p.og || '') : p.og || '');
  if (U && p.n) U.delete(p.n);
  const x = window.nomGen(pla, U, r);
  p.n = x.n;
  p.g_ = x.g;
  return p;
};
// Raccourci pour écrire « ...nomNG(planète, U) » dans la fiche d'un nouveau joueur : { n, g_ }.
window.nomNG = function (pl, U, r) {
  const x = window.nomGen(pl, U, r);
  return { n: x.n, g_: x.g };
};
