-- SAMPLE DATA, VERIFY EVERY ROW BEFORE LAUNCH
-- Seed data for TFIBANISA.in (12 Telugu films: 10 mainstream + 2 devotional/mythological)

-- ============================================================================
-- 1. PEOPLE (Heroes & Heroines)
-- ============================================================================

INSERT INTO public.people (id, name, aliases, role) VALUES
  ('10000000-0000-0000-0000-000000000001', 'Allu Arjun', ARRAY['Bunny', 'Stylish Star', 'Icon Star', 'AA'], 'hero'),
  ('10000000-0000-0000-0000-000000000002', 'Prabhas', ARRAY['Rebel Star', 'Darling', 'Uppalapati Prabhas Raju'], 'hero'),
  ('10000000-0000-0000-0000-000000000003', 'NTR Jr', ARRAY['Jr NTR', 'NTR', 'Tarak', 'Young Tiger'], 'hero'),
  ('10000000-0000-0000-0000-000000000004', 'Ram Charan', ARRAY['Charan', 'Mega Power Star', 'RC'], 'hero'),
  ('10000000-0000-0000-0000-000000000005', 'Vijay Deverakonda', ARRAY['Vijay Devarakonda', 'Rowdy', 'VD'], 'hero'),
  ('10000000-0000-0000-0000-000000000006', 'Mahesh Babu', ARRAY['Mahesh', 'Superstar', 'Prince', 'SSMB'], 'hero'),
  ('10000000-0000-0000-0000-000000000007', 'Nani', ARRAY['Natural Star', 'Ghanta Naveen Babu'], 'hero'),
  ('10000000-0000-0000-0000-000000000008', 'Pawan Kalyan', ARRAY['PK', 'Power Star', 'PSPK'], 'hero'),
  ('10000000-0000-0000-0000-000000000009', 'Nandamuri Balakrishna', ARRAY['Balakrishna', 'Balayya', 'NBK'], 'hero'),
  ('10000000-0000-0000-0000-000000000010', 'Nagarjuna Akkineni', ARRAY['Nagarjuna', 'King Nagarjuna', 'Nag'], 'hero'),

  ('20000000-0000-0000-0000-000000000001', 'Rashmika Mandanna', ARRAY['Rashmika', 'National Crush'], 'heroine'),
  ('20000000-0000-0000-0000-000000000002', 'Tamannaah Bhatia', ARRAY['Tamannaah', 'Tamannah', 'Tamanna'], 'heroine'),
  ('20000000-0000-0000-0000-000000000003', 'Alia Bhatt', ARRAY['Alia'], 'heroine'),
  ('20000000-0000-0000-0000-000000000004', 'Kajal Aggarwal', ARRAY['Kajal', 'Kajal Agarwal'], 'heroine'),
  ('20000000-0000-0000-0000-000000000005', 'Shalini Pandey', ARRAY['Shalini'], 'heroine'),
  ('20000000-0000-0000-0000-000000000006', 'Ileana DCruz', ARRAY['Ileana', 'Ileana D Cruz'], 'heroine'),
  ('20000000-0000-0000-0000-000000000007', 'Samantha Ruth Prabhu', ARRAY['Samantha', 'Sam', 'Samantha Akkineni'], 'heroine'),
  ('20000000-0000-0000-0000-000000000008', 'Pooja Hegde', ARRAY['Pooja'], 'heroine'),
  ('20000000-0000-0000-0000-000000000009', 'Nayanthara', ARRAY['Nayantara', 'Nayan'], 'heroine'),
  ('20000000-0000-0000-0000-000000000010', 'Ramya Krishnan', ARRAY['Ramya Krishna'], 'heroine')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. MOVIES (12 sample Telugu movies)
-- ============================================================================

INSERT INTO public.movies (
  id, title, aliases, year, hero_ids, heroine_ids, genre, is_devotional, difficulty, hint1, hint2, active
) VALUES
  (
    '30000000-0000-0000-0000-000000000001',
    'Pushpa: The Rise',
    ARRAY['Pushpa', 'Pushpa 1', 'Pushpa Part 1', 'Pushpa The Rise'],
    2021,
    ARRAY['10000000-0000-0000-0000-000000000001']::uuid[],
    ARRAY['20000000-0000-0000-0000-000000000001']::uuid[],
    'Action Drama',
    false,
    1,
    'A daily-wage labourer rises to rule red sandalwood smuggling in the Seshachalam forest.',
    'Famous tilted-shoulder swag and a fiery refusal to bow down.',
    true
  ),
  (
    '30000000-0000-0000-0000-000000000002',
    'Baahubali: The Beginning',
    ARRAY['Baahubali', 'Bahubali', 'Baahubali 1', 'Bahubali 1', 'Baahubali Part 1'],
    2015,
    ARRAY['10000000-0000-0000-0000-000000000002']::uuid[],
    ARRAY['20000000-0000-0000-0000-000000000002']::uuid[],
    'Epic Action',
    false,
    1,
    'A village youth climbs a massive waterfall and uncovers his royal lineage in Mahishmati.',
    'Left everyone asking why Kattappa betrayed the king.',
    true
  ),
  (
    '30000000-0000-0000-0000-000000000003',
    'RRR',
    ARRAY['Roudram Ranam Rudhiram', 'Triple R'],
    2022,
    ARRAY['10000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000004']::uuid[],
    ARRAY['20000000-0000-0000-0000-000000000003']::uuid[],
    'Period Action',
    false,
    1,
    'Fictional tale uniting two real-life Telugu freedom fighters in 1920s Delhi.',
    'Fire and Water team up, and a song from it won an Academy Award.',
    true
  ),
  (
    '30000000-0000-0000-0000-000000000004',
    'Magadheera',
    ARRAY['Magadira'],
    2009,
    ARRAY['10000000-0000-0000-0000-000000000004']::uuid[],
    ARRAY['20000000-0000-0000-0000-000000000004']::uuid[],
    'Fantasy Action',
    false,
    1,
    'A bike stuntman remembers his past life as a royal warrior from 400 years ago.',
    'Features an iconic 100-soldier single-handed sword battle.',
    true
  ),
  (
    '30000000-0000-0000-0000-000000000005',
    'Arjun Reddy',
    ARRAY['Arjun Reddi'],
    2017,
    ARRAY['10000000-0000-0000-0000-000000000005']::uuid[],
    ARRAY['20000000-0000-0000-0000-000000000005']::uuid[],
    'Romantic Drama',
    false,
    1,
    'A brilliant medical student spirals into self-destruction after a painful breakup.',
    'Set in Mangalore and Hyderabad with an intense bearded surgeon lead.',
    true
  ),
  (
    '30000000-0000-0000-0000-000000000006',
    'Pokiri',
    ARRAY['Pokiri 2006'],
    2006,
    ARRAY['10000000-0000-0000-0000-000000000006']::uuid[],
    ARRAY['20000000-0000-0000-0000-000000000006']::uuid[],
    'Action Thriller',
    false,
    1,
    'A carefree street mercenary infiltrates Hyderabad gangs while hiding a massive secret.',
    'Contains the legendary dialogue about shooting once and keeping your word.',
    true
  ),
  (
    '30000000-0000-0000-0000-000000000007',
    'Eega',
    ARRAY['Ega', 'Naan Ee', 'Makkhi'],
    2012,
    ARRAY['10000000-0000-0000-0000-000000000007']::uuid[],
    ARRAY['20000000-0000-0000-0000-000000000007']::uuid[],
    'Fantasy Revenge',
    false,
    2,
    'A murdered young man is reincarnated as a tiny insect to protect his sweetheart.',
    'The villain tries every trap to squash a buzzing avenger.',
    true
  ),
  (
    '30000000-0000-0000-0000-000000000008',
    'Ala Vaikunthapurramuloo',
    ARRAY['Ala Vaikuntapuramlo', 'AVPL', 'Ala Vaikuntapurramuloo'],
    2020,
    ARRAY['10000000-0000-0000-0000-000000000001']::uuid[],
    ARRAY['20000000-0000-0000-0000-000000000008']::uuid[],
    'Family Entertainer',
    false,
    2,
    'Swapped at birth, a middle-class son grows up under a strict dad before entering his real family mansion.',
    'Famous boardroom song remix and stylish coat-twirl fights.',
    true
  ),
  (
    '30000000-0000-0000-0000-000000000009',
    'Attarintiki Daredi',
    ARRAY['Atharintiki Daredi', 'AD'],
    2013,
    ARRAY['10000000-0000-0000-0000-000000000008']::uuid[],
    ARRAY['20000000-0000-0000-0000-000000000007']::uuid[],
    'Family Comedy',
    false,
    2,
    'A billionaire heir works undercover as a driver in his estranged aunt’s house to reunite his family.',
    'A hilarious train/living-room comedy sequence and a viral folk song sung by the hero.',
    true
  ),
  (
    '30000000-0000-0000-0000-000000000010',
    'Rangasthalam',
    ARRAY['Rangasthalam 1985'],
    2018,
    ARRAY['10000000-0000-0000-0000-000000000004']::uuid[],
    ARRAY['20000000-0000-0000-0000-000000000007']::uuid[],
    'Period Rural Drama',
    false,
    2,
    'A cheerful partially deaf boat-motor mechanic fights a ruthless village president in the 1980s.',
    'Chitti Babu and Rama Lakshmi romance along the Godavari canals.',
    true
  ),
  (
    '30000000-0000-0000-0000-000000000011',
    'Sri Rama Rajyam',
    ARRAY['Srirama Rajyam', 'Sri Ramarajyam'],
    2011,
    ARRAY['10000000-0000-0000-0000-000000000009']::uuid[],
    ARRAY['20000000-0000-0000-0000-000000000009']::uuid[],
    'Mythological',
    true,
    2,
    'Retelling of the Uttara Kanda chapter focusing on Lava, Kusa, and Valmiki ashram.',
    'Ilaiyaraaja scored classic devotional melodies for this Bapu directorial.',
    true
  ),
  (
    '30000000-0000-0000-0000-000000000012',
    'Annamayya',
    ARRAY['Annamacharya'],
    1997,
    ARRAY['10000000-0000-0000-0000-000000000010']::uuid[],
    ARRAY['20000000-0000-0000-0000-000000000010']::uuid[],
    'Devotional Biopic',
    true,
    2,
    'Biographical tale of the 15th-century Tirumala saint-poet who composed thousands of keerthanas.',
    'Directed by K. Raghavendra Rao with unforgettable Venkateswara bhakti songs.',
    true
  )
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 3. SONGS (2 songs per movie, titles & aliases only - no lyrics)
-- ============================================================================

INSERT INTO public.songs (id, movie_id, title, aliases) VALUES
  -- Pushpa: The Rise
  ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', 'Srivalli', ARRAY['Srivali', 'Sreevalli']),
  ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001', 'Oo Antava Oo Oo Antava', ARRAY['Oo Antava', 'U Antava', 'Oo Antava Mama']),

  -- Baahubali: The Beginning
  ('40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000002', 'Dheevara', ARRAY['Dhivara', 'Deevara']),
  ('40000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000002', 'Mamatala Talli', ARRAY['Mamathala Thalli', 'Mamatala Thalli']),

  -- RRR
  ('40000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000003', 'Naatu Naatu', ARRAY['Natu Natu', 'Naatu']),
  ('40000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000003', 'Dosti', ARRAY['Dhosti']),

  -- Magadheera
  ('40000000-0000-0000-0000-000000000007', '30000000-0000-0000-0000-000000000004', 'Panchadara Bomma', ARRAY['Panchadhara Bomma']),
  ('40000000-0000-0000-0000-000000000008', '30000000-0000-0000-0000-000000000004', 'Dheera Dheera', ARRAY['Dhira Dhira', 'Dheera Dheera Dheera']),

  -- Arjun Reddy
  ('40000000-0000-0000-0000-000000000009', '30000000-0000-0000-0000-000000000005', 'Emitemitemo', ARRAY['Emitemitemo', 'Emitemitemo Song']),
  ('40000000-0000-0000-0000-000000000010', '30000000-0000-0000-0000-000000000005', 'Madhurame', ARRAY['Madhuramey']),

  -- Pokiri
  ('40000000-0000-0000-0000-000000000011', '30000000-0000-0000-0000-000000000006', 'Dole Dole', ARRAY['Dole Dole Than', 'Dolay Dolay']),
  ('40000000-0000-0000-0000-000000000012', '30000000-0000-0000-0000-000000000006', 'Gala Gala', ARRAY['Gala Gala Paruthunna']),

  -- Eega
  ('40000000-0000-0000-0000-000000000013', '30000000-0000-0000-0000-000000000007', 'Nene Nani Ne', ARRAY['Nene Nanine', 'Nene Nani']),
  ('40000000-0000-0000-0000-000000000014', '30000000-0000-0000-0000-000000000007', 'Konchem Konchem', ARRAY['Koncham Koncham']),

  -- Ala Vaikunthapurramuloo
  ('40000000-0000-0000-0000-000000000015', '30000000-0000-0000-0000-000000000008', 'Butta Bomma', ARRAY['Buttabomma']),
  ('40000000-0000-0000-0000-000000000016', '30000000-0000-0000-0000-000000000008', 'Samajavaragamana', ARRAY['Samaja Varagamana']),

  -- Attarintiki Daredi
  ('40000000-0000-0000-0000-000000000017', '30000000-0000-0000-0000-000000000009', 'Aaradugula Bullet', ARRAY['Aradugula Bullet']),
  ('40000000-0000-0000-0000-000000000018', '30000000-0000-0000-0000-000000000009', 'Kaatama Rayuda', ARRAY['Katama Rayuda', 'Kaatam Rayuda']),

  -- Rangasthalam
  ('40000000-0000-0000-0000-000000000019', '30000000-0000-0000-0000-000000000010', 'Yentha Sakkagunnaave', ARRAY['Entha Sakkagunnave', 'Yentha Sakkagunnave']),
  ('40000000-0000-0000-0000-000000000020', '30000000-0000-0000-0000-000000000010', 'Jigelu Rani', ARRAY['Jigalu Rani']),

  -- Sri Rama Rajyam
  ('40000000-0000-0000-0000-000000000021', '30000000-0000-0000-0000-000000000011', 'Jagadananda Karaka', ARRAY['Jagadanandakaraka']),
  ('40000000-0000-0000-0000-000000000022', '30000000-0000-0000-0000-000000000011', 'Seetha Seemantham', ARRAY['Sita Seemantham']),

  -- Annamayya
  ('40000000-0000-0000-0000-000000000023', '30000000-0000-0000-0000-000000000012', 'Brahma Kadigina Paadamu', ARRAY['Brahma Kadigina Padamu']),
  ('40000000-0000-0000-0000-000000000024', '30000000-0000-0000-0000-000000000012', 'Ele Ele Maradala', ARRAY['Yele Yele Maradala'])
ON CONFLICT (id) DO NOTHING;
