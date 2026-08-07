const admin = require('firebase-admin');
const path = require('path');

const serviceAccount = require('../config/serviceAccountKey.json');
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

// Structure: classes > subjects > chapters
const syllabusData = {
  1: {
    subjects: {
      'Mathematics': ['Shapes and Space', 'Numbers from One to Nine', 'Addition', 'Subtraction', 'Numbers from Ten to Twenty', 'Time', 'Measurement', 'Numbers from Twenty-one to Fifty', 'Data Handling', 'Patterns', 'Numbers', 'Money', 'How Many'],
      'English': ['A Happy Child', 'Three Little Pigs', 'After a Bath', 'The Bubble, the Straw and the Shoe', 'One Little Kitten', 'Lalu and Peelu', 'Once I Saw a Little Bird', 'Mittu and the Yellow Mango', 'Merry Go Round', 'Circle', 'If I Were an Apple', 'Our Tree', 'A Kite', 'Sundari'],
      'Hindi': ['Jhoola', 'Aam Ki Kahani', 'Patte Hi Patte', 'Pakodi', 'Rasoi Ghar', 'Chooho! Myaau So Rahi Hai', 'Bandar Aur Gilhari', 'Titli Aur Kali', 'Bulu', 'Meethi Sarangi', 'Tesu Raja Beech Bazar', 'Bus Ke Neeche Baagh', 'Bakri Aur Bhediya'],
      'EVS (Environmental Studies)': ['About Me', 'Others in My World', 'My Needs - Food', 'My Needs - Water', 'My Needs - Shelter', 'My Needs - Clothing', 'Keeping Fit', 'Safety Rules']
    }
  },
  2: {
    subjects: {
      'Mathematics': ['What is Long, What is Round?', 'Counting in Groups', 'How Much Can You Carry?', 'Counting in Tens', 'Patterns', 'Footprints', 'Jugs and Mugs', 'Tens and Ones', 'My Funday', 'Add Our Points', 'Lines and Lines', 'Give and Take', 'The Longest Step', 'Birds Come, Birds Go', 'How Many Ponytails?'],
      'English': ['First Day at School', 'Haldi\'s Adventure', 'I am Lucky!', 'I Want', 'A Smile', 'The Wind and the Sun', 'Rain', 'Storm in the Garden', 'Zoo Manners', 'Funny Bunny', 'Mr. Nobody', 'Curlylocks and the Three Bears', 'On My Blackboard I can Draw', 'Make it Shorter', 'I am the Music Man', 'The Mumbai Musicians', 'Granny Granny Please Comb my Hair', 'The Magic Porridge Pot', 'Strange Talk', 'The Grasshopper and the Ant'],
      'Hindi': ['Oont Chala', 'Bhalu Ne Kheli Football', 'Myaau, Myaau', 'Adhik Balwaan Kaun?', 'Dost Ki Madad', 'Bahut Hua', 'Meri Kitaab', 'Titali Aur Kali', 'Bulbul', 'Meethi Sarangi', 'Tesu Raja Beech Bazaar', 'Bus Ke Neeche Baagh', 'Sooraj Jaldi Aana Ji', 'Natkhat Chooha', 'Ekki-Dokki'],
      'EVS (Environmental Studies)': ['My Body', 'My Family', 'Festivals and Fun', 'Food We Eat', 'Clothes We Wear', 'Our Neighborhood', 'Plants Around Us', 'Animals Around Us']
    }
  },
  3: {
    subjects: {
      'Mathematics': ['Where to Look From', 'Fun with Numbers', 'Give and Take', 'Long and Short', 'Shapes and Designs', 'Fun with Give and Take', 'Time Goes On', 'Who is Heavier?', 'How Many Times?', 'Play with Patterns', 'Jugs and Mugs', 'Can We Share?', 'Smart Charts', 'Rupees and Paise'],
      'English': ['Good Morning', 'The Magic Garden', 'Bird Talk', 'Nina and the Baby Sparrows', 'Little by Little', 'The Enormous Turnip', 'Sea Song', 'A Little Fish Story', 'The Balloon Man', 'The Yellow Butterfly', 'Trains', 'The Story of the Road', 'Puppy and I', 'Little Tiger, Big Tiger', 'What\'s in the Mailbox?', 'My Silly Sister', 'Don\'t Tell', 'He is My Brother', 'How Creatures Move', 'The Ship of the Desert'],
      'Hindi': ['Kakkhoo', 'Shekhibaaz Makkhi', 'Chand Wali Amma', 'Man Karta Hai', 'Bahadur Bitto', 'Hamse Sab Kahte', 'Tiptipwa', 'Bandar Baant', 'Akla Badi ya Bhains', 'Kyonji Mal aur Kaise Kaisliya', 'Meera Bahan aur Baagh', 'Jab Mujhe Saanp ne Kata', 'Mirch ka Maza', 'Sabse Achha Ped', 'Pattiyo ka Chidiya Ghar'],
      'EVS (Environmental Studies)': ['Poonam\'s Day Out', 'The Plant Fairy', 'Water O\' Water!', 'Our First School', 'Chhotu\'s House', 'Foods We Eat', 'Saying without Speaking', 'Flying High', 'It\'s Raining', 'What is Cooking', 'From Here to There', 'Work We Do', 'Sharing Our Feelings', 'The Story of Food', 'Making Pots', 'Games We Play', 'Here comes a Letter', 'A House Like This', 'Our Friends - Animals', 'Drop by Drop', 'Families can be Different', 'Left-Right', 'A Beautiful Cloth', 'Web of Life']
    }
  },
  4: {
    subjects: {
      'Mathematics': ['Building with Bricks', 'Long and Short', 'A Trip to Bhopal', 'Tick-Tick-Tick', 'The Way The World Looks', 'The Junk Seller', 'Jugs and Mugs', 'Carts and Wheels', 'Halves and Quarters', 'Play with Patterns', 'Tables and Shares', 'How Heavy? How Light?', 'Fields and Fences', 'Smart Charts'],
      'English': ['Wake Up!', 'Neha\'s Alarm Clock', 'Noses', 'The Little Fir Tree', 'Run!', 'Nasruddin\'s Aim', 'Alice in Wonderland', 'Why?', 'Don\'t be Afraid of the Dark', 'Helen Keller', 'The Donkey', 'I had a Little Pony', 'The Milkman\'s Cow', 'Hiawatha', 'The Scholar\'s Mother Tongue', 'A Watering Rhyme', 'The Giving Tree', 'Books', 'Going to buy a Book', 'The Naughty Boy', 'Pinocchio'],
      'Hindi': ['Man Ke Bhole Bhale Badal', 'Jaisa Sawal Waisa Jawab', 'Kirmich Ki Gend', 'Papa Jab Bachche The', 'Dost Ki Poshak', 'Naav Banao Naav Banao', 'Daan Ka Hisab', 'Kaun?', 'Swatantrata Ki Oor', 'Thapp Roti Thapp Dal', 'Padakku Ki Soojh', 'Sunita Ki Pahiya Kursi', 'Hudhud', 'Muft Hi Muft'],
      'EVS (Environmental Studies)': ['Going to School', 'Ear to Ear', 'A Day with Nandu', 'The Story of Amrita', 'Anita and the Honeybees', 'Omana\'s Journey', 'From the Window', 'Reaching Grandmother\'s House', 'Changing Families', 'Hu Tu Tu, Hu Tu Tu', 'The Valley of Flowers', 'Changing Times', 'A River\'s Tale', 'Basva\'s Farm', 'From Market to Home', 'A Busy Month', 'Nandita in Mumbai', 'Too Much Water, Too Little Water', 'Abdul in the Garden', 'Eating Together', 'Food and Fun', 'The World in my Home', 'Pochampalli', 'Home and Abroad', 'Spicy Riddles', 'Defence Officer: Wahida', 'Chuskit Goes to School']
    }
  },
  5: {
    subjects: {
      'Mathematics': ['The Fish Tale', 'Shapes and Angles', 'How Many Squares?', 'Parts and Wholes', 'Does it Look the Same?', 'Be My Multiple, I\'ll be Your Factor', 'Can You See the Pattern?', 'Mapping Your Way', 'Boxes and Sketches', 'Tenths and Hundredths', 'Area and its Boundary', 'Smart Charts', 'Ways to Multiply and Divide', 'How Big? How Heavy?'],
      'English': ['Ice-cream Man', 'Wonderful Waste!', 'Teamwork', 'Flying Together', 'My Shadow', 'Robinson Crusoe Discovers a footprint', 'Crying', 'My Elder Brother', 'The Lazy Frog', 'Rip Van Winkle', 'Class Discussion', 'The Talkative Barber', 'Topsy-turvy Land', 'Gulliver\'s Travels', 'Nobody\'s Friend', 'The Little Bully', 'Sing a Song of People', 'Around the World', 'Malu Bhalu', 'Who will be Ningthou?'],
      'Hindi': ['Raakh Ki Rassi', 'Faslon Ke Tyohar', 'Khilone Wala', 'Nanha Fankar', 'Jahan Chah Wahan Raah', 'Chitthi Ka Safar', 'Dakiye Ki Kahani, Kanwar Singh Ki Jubani', 'Ve Din Bhi Kya Din The', 'Ek Maa Ki Bebasi', 'Ek Din Ki Badshahat', 'Chawal Ki Rotiyan', 'Guru Aur Chela', 'Swami Ki Dadi', 'Bagh Aaya Us Raat', 'Bishan Ki Dileri', 'Pani Re Pani', 'Chhoti Si Hamari Nadi', 'Chunauti Himalay Ki'],
      'EVS (Environmental Studies)': ['Super Senses', 'A Snake Charmer\'s Story', 'From Tasting to Digesting', 'Mangoes Round the Year', 'Seeds and Seeds', 'Every Drop Counts', 'Experiments with Water', 'A Treat for Mosquitoes', 'Up You Go!', 'Walls Tell Stories', 'Sunita in Space', 'What if it Finishes...?', 'A Shelter so High!', 'When the Earth Shook!', 'Blow Hot, Blow Cold', 'Who will do this Work?', 'Across the Wall', 'No Place for Us?', 'A Seed tells a Farmer\'s Story', 'Whose Forests?', 'Like Father, Like Daughter', 'On the Move Again']
    }
  },
  6: {
    subjects: {
      'Mathematics': ['Knowing Our Numbers', 'Whole Numbers', 'Playing with Numbers', 'Basic Geometrical Ideas', 'Understanding Elementary Shapes', 'Integers', 'Fractions', 'Decimals', 'Data Handling', 'Mensuration', 'Algebra', 'Ratio and Proportion', 'Symmetry', 'Practical Geometry'],
      'Science': ['Food: Where Does it Come From?', 'Components of Food', 'Fibre to Fabric', 'Sorting Materials into Groups', 'Separation of Substances', 'Changes Around Us', 'Getting to Know Plants', 'Body Movements', 'The Living Organisms and Their Surroundings', 'Motion and Measurement of Distances', 'Light, Shadows and Reflections', 'Electricity and Circuits', 'Fun with Magnets', 'Water', 'Air Around Us', 'Garbage In, Garbage Out'],
      'Social Science (History)': ['What, Where, How and When?', 'From Hunting-Gathering to Growing Food', 'In the Earliest Cities', 'What Books and Burials Tell Us', 'Kingdoms, Kings and an Early Republic', 'New Questions and Ideas', 'Ashoka, The Emperor Who Gave Up War', 'Vital Villages, Thriving Towns', 'Traders, Kings and Pilgrims', 'New Empires and Kingdoms', 'Buildings, Paintings and Books'],
      'Social Science (Geography)': ['The Earth in the Solar System', 'Globe: Latitudes and Longitudes', 'Motions of the Earth', 'Maps', 'Major Domains of the Earth', 'Major Landforms of the Earth', 'Our Country - India', 'India: Climate, Vegetation and Wildlife'],
      'Social Science (Civics)': ['Understanding Diversity', 'Diversity and Discrimination', 'What is Government?', 'Key Elements of a Democratic Government', 'Panchayati Raj', 'Rural Administration', 'Urban Administration', 'Rural Livelihoods', 'Urban Livelihoods'],
      'English': ['Who Did Patrick\'s Homework?', 'A House, A Home', 'How the Dog Found Himself a New Master!', 'The Kite', 'Taro\'s Reward', 'The Quarrel', 'An Indian-American Woman in Space', 'Beauty', 'A Different Kind of School', 'Where Do All the Teachers Go?', 'Who I Am', 'The Wonderful Words', 'Fair Play', 'A Game of Chance', 'Vocation', 'Desert Animals', 'Whatif', 'The Banyan Tree'],
      'Hindi': ['Wah Chidiya Jo', 'Bachpan', 'Nadaan Dost', 'Chaand Se Thodi Si Gappe', 'Aksharon Ka Mahatva', 'Paar Nazar Ke', 'Saathi Haath Badhana', 'Aise-Aise', 'Ticket Album', 'Jhansi Ki Rani', 'Jo Dekhkar Bhi Nahi Dekhte', 'Sansaar Pustak Hai', 'Main Sabse Chhoti Houn', 'Lokgeet', 'Naukar', 'Van Ke Marg Mein', 'Saans-Saans Mein Baans'],
      'Sanskrit': ['Shabdparichayah I', 'Shabdparichayah II', 'Shabdparichayah III', 'Vidyalaya', 'Vrikshah', 'Samudratatah', 'Bakasya Pratikarah', 'Sukti Stabakah', 'Kridaspardha', 'Krishika Karmaniratah', 'Dashamah Tvam Asi', 'Vimanayanam Rachayam', 'Ahaha Aaa Cha']
    }
  },
  7: {
    subjects: {
      'Mathematics': ['Integers', 'Fractions and Decimals', 'Data Handling', 'Simple Equations', 'Lines and Angles', 'The Triangle and its Properties', 'Congruence of Triangles', 'Comparing Quantities', 'Rational Numbers', 'Practical Geometry', 'Perimeter and Area', 'Algebraic Expressions', 'Exponents and Powers', 'Symmetry', 'Visualising Solid Shapes'],
      'Science': ['Nutrition in Plants', 'Nutrition in Animals', 'Fibre to Fabric', 'Heat', 'Acids, Bases and Salts', 'Physical and Chemical Changes', 'Weather, Climate and Adaptations of Animals to Climate', 'Winds, Storms and Cyclones', 'Soil', 'Respiration in Organisms', 'Transportation in Animals and Plants', 'Reproduction in Plants', 'Motion and Time', 'Electric Current and its Effects', 'Light', 'Water: A Precious Resource', 'Forests: Our Lifeline', 'Wastewater Story'],
      'Social Science (History)': ['Tracing Changes Through a Thousand Years', 'New Kings and Kingdoms', 'The Delhi Sultans', 'The Mughal Empire', 'Rulers and Buildings', 'Towns, Traders and Craftspersons', 'Tribes, Nomads and Settled Communities', 'Devotional Paths to the Divine', 'The Making of Regional Cultures', 'Eighteenth-Century Political Formations'],
      'Social Science (Geography)': ['Environment', 'Inside Our Earth', 'Our Changing Earth', 'Air', 'Water', 'Natural Vegetation and Wildlife', 'Human Environment—Settlement, Transport and Communication', 'Human Environment Interactions', 'Life in the Temperate Grasslands', 'Life in the Deserts'],
      'Social Science (Civics)': ['On Equality', 'Role of the Government in Health', 'How the State Government Works', 'Growing Up as Boys and Girls', 'Women Change the World', 'Understanding Media', 'Understanding Advertising', 'Markets Around Us', 'A Shirt in the Market'],
      'English': ['Three Questions', 'The Squirrel', 'A Gift of Chappals', 'The Rebel', 'Gopal and the Hilsa Fish', 'The Shed', 'The Ashes That Made Trees Bloom', 'Chivvy', 'Quality', 'Trees', 'Expert Detectives', 'Mystery of the Talking Fan', 'The Invention of Vita-Wonk', 'Dad and the Cat and the Tree', 'Fire: Friend and Foe', 'Meadow Surprises', 'A Bicycle in Good Repair', 'Garden Snake', 'The Story of Cricket'],
      'Hindi': ['Hum Panchhi Unmukt Gagan Ke', 'Dadi Maa', 'Himalaya Ki Betiyan', 'Kathputli', 'Mithaiwala', 'Rakt Aur Hamara Sharir', 'Papa Kho Gaye', 'Shaam Ek Kisan', 'Chidiya Ki Bachi', 'Apurv Anubhav', 'Rahim Ke Dohe', 'Kancha', 'Ek Tinka', 'Khanpan Ki Badalti Tasvir', 'Neelkanth', 'Bhor Aur Barkha', 'Veer Kunwar Singh', 'Sangharsh Ke Karan Main Tunukmizaj Ho Gaya: Dhanraj', 'Ashram Ka Anumanit Vyay'],
      'Sanskrit': ['Subhashitani', 'Durbuddhi Vinashyati', 'Swavalambanam', 'Pandita Ramabai', 'Sadacharah', 'Sankalpah Siddhidayah', 'Trivarnah Dhvajah', 'Ahamapi Vidyalayam Gamishyami', 'Vishwabandhutvam', 'Samvayo Hi Durjayah', 'Vidyadhanam', 'Amritam Sanskritam', 'Lalanageetam']
    }
  },
  8: {
    subjects: {
      'Mathematics': ['Rational Numbers', 'Linear Equations in One Variable', 'Understanding Quadrilaterals', 'Practical Geometry', 'Data Handling', 'Squares and Square Roots', 'Cubes and Cube Roots', 'Comparing Quantities', 'Algebraic Expressions and Identities', 'Visualising Solid Shapes', 'Mensuration', 'Exponents and Powers', 'Direct and Inverse Proportions', 'Factorisation', 'Introduction to Graphs', 'Playing with Numbers'],
      'Science': ['Crop Production and Management', 'Microorganisms: Friend and Foe', 'Synthetic Fibres and Plastics', 'Materials: Metals and Non-Metals', 'Coal and Petroleum', 'Combustion and Flame', 'Conservation of Plants and Animals', 'Cell - Structure and Functions', 'Reproduction in Animals', 'Reaching the Age of Adolescence', 'Force and Pressure', 'Friction', 'Sound', 'Chemical Effects of Electric Current', 'Some Natural Phenomena', 'Light', 'Stars and the Solar System', 'Pollution of Air and Water'],
      'Social Science (History)': ['How, When and Where', 'From Trade to Territory', 'Ruling the Countryside', 'Tribals, Dikus and the Vision of a Golden Age', 'When People Rebel', 'Weavers, Iron Smelters and Factory Owners', 'Civilising the "Native", Educating the Nation', 'Women, Caste and Reform', 'The Making of the National Movement', 'India After Independence'],
      'Social Science (Geography)': ['Resources', 'Land, Soil, Water, Natural Vegetation and Wildlife Resources', 'Mineral and Power Resources', 'Agriculture', 'Industries', 'Human Resources'],
      'Social Science (Civics)': ['The Indian Constitution', 'Understanding Secularism', 'Why Do We Need a Parliament?', 'Understanding Laws', 'Judiciary', 'Understanding Our Criminal Justice System', 'Understanding Marginalisation', 'Confronting Marginalisation', 'Public Facilities', 'Law and Social Justice'],
      'English': ['The Best Christmas Present in the World', 'The Ant and the Cricket', 'The Tsunami', 'Geography Lesson', 'Glimpses of the Past', 'Macavity: The Mystery Cat', 'Bepin Choudhury\'s Lapse of Memory', 'The Last Bargain', 'The Summit Within', 'The School Boy', 'This is Jody\'s Fawn', 'A Visit to Cambridge', 'A Short Monsoon Diary', 'On the Grasshopper and Cricket', 'The Great Stone Face - I', 'The Great Stone Face - II'],
      'Hindi': ['Dhwani', 'Lakh Ki Chudiyan', 'Bus Ki Yatra', 'Deewano Ki Hasti', 'Chitthiyon Ki Anoothi Duniya', 'Bhagwan Ke Dakiye', 'Kya Nirash Hua Jaye', 'Yeh Sabse Kathin Samay Nahi', 'Kabir Ki Saakhiyan', 'Kaamchor', 'Jab Cinema Ne Bolna Seekha', 'Sudama Charit', 'Jahan Pahiya Hai', 'Akbari Lota', 'Sur Ke Pad', 'Pani Ki Kahani', 'Baaz Aur Saanp', 'Topi'],
      'Sanskrit': ['Subhashitani', 'Bilasya Vani Na Kadapi Me Shruta', 'Digibharatam', 'Sadaiva Purato Nidhehi Charanam', 'Kantakenaiva Kantakam', 'Griham Shunyam Sutam Vina', 'Bharatjanataham', 'Sansarsagarasya Nayakah', 'Saptabhaginyah', 'Nitinivanitam', 'Savitribai Phule', 'Kah Rakshati Kah Rakshitah', 'Kshitau Rajate Bharatswarnabhumi', 'Aryabhatah']
    }
  },
  9: {
    subjects: {
      'Mathematics': ['Number Systems', 'Polynomials', 'Coordinate Geometry', 'Linear Equations in Two Variables', 'Introduction to Euclid\'s Geometry', 'Lines and Angles', 'Triangles', 'Quadrilaterals', 'Areas of Parallelograms and Triangles', 'Circles', 'Constructions', 'Heron\'s Formula', 'Surface Areas and Volumes', 'Statistics', 'Probability'],
      'Science': ['Matter in Our Surroundings', 'Is Matter Around Us Pure', 'Atoms and Molecules', 'Structure of the Atom', 'The Fundamental Unit of Life', 'Tissues', 'Diversity in Living Organisms', 'Motion', 'Force and Laws of Motion', 'Gravitation', 'Work and Energy', 'Sound', 'Why Do We Fall Ill', 'Natural Resources', 'Improvement in Food Resources'],
      'Social Science (History)': ['The French Revolution', 'Socialism in Europe and the Russian Revolution', 'Nazism and the Rise of Hitler', 'Forest Society and Colonialism', 'Pastoralists in the Modern World'],
      'Social Science (Geography)': ['India - Size and Location', 'Physical Features of India', 'Drainage', 'Climate', 'Natural Vegetation and Wildlife', 'Population'],
      'Social Science (Civics)': ['What is Democracy? Why Democracy?', 'Constitutional Design', 'Electoral Politics', 'Working of Institutions', 'Democratic Rights'],
      'Social Science (Economics)': ['The Story of Village Palampur', 'People as Resource', 'Poverty as a Challenge', 'Food Security in India'],
      'English': ['The Fun They Had', 'The Road Not Taken', 'The Sound of Music', 'Wind', 'The Little Girl', 'Rain on the Roof', 'A Truly Beautiful Mind', 'The Lake Isle of Innisfree', 'The Snake and the Mirror', 'A Legend of the Northland', 'My Childhood', 'No Men Are Foreign', 'Packing', 'The Duck and the Kangaroo', 'Reach for the Top', 'On Killing a Tree', 'The Bond of Love', 'The Snake Trying', 'Kathmandu', 'A Slumber Did My Spirit Seal', 'If I Were You'],
      'Hindi': ['Do Bailon Ki Katha', 'Lhasa Ki Aur', 'Upbhoktavad Ki Sanskriti', 'Sanwale Sapno Ki Yaad', 'Nana Saheb Ki Putri Maina Ko Bhasm Kar Diya Gaya', 'Premchand Ke Phate Joote', 'Mere Bachpan Ke Din', 'Ek Kutta Aur Ek Maina', 'Sakhiyan Aur Sabad', 'Vaakh', 'Savaiye', 'Kaidi Aur Kokila', 'Gram Shree', 'Chandra Gahna Se Lautti Ber', 'Megh Aaye', 'Yamraj Ki Disha', 'Bachche Kaam Par Ja Rahe Hain'],
      'IT/Computer (Optional)': ['Introduction to IT-ITeS Industry', 'Data Entry & Keyboarding Skills', 'Digital Documentation', 'Electronic Spreadsheet', 'Digital Presentation']
    }
  },
  10: {
    subjects: {
      'Mathematics': ['Real Numbers', 'Polynomials', 'Pair of Linear Equations in Two Variables', 'Quadratic Equations', 'Arithmetic Progressions', 'Triangles', 'Coordinate Geometry', 'Introduction to Trigonometry', 'Some Applications of Trigonometry', 'Circles', 'Constructions', 'Areas Related to Circles', 'Surface Areas and Volumes', 'Statistics', 'Probability'],
      'Science': ['Chemical Reactions and Equations', 'Acids Bases and Salts', 'Metals and Non-metals', 'Carbon and its Compounds', 'Periodic Classification of Elements', 'Life Processes', 'Control and Coordination', 'How do Organisms Reproduce?', 'Heredity and Evolution', 'Light - Reflection and Refraction', 'The Human Eye and the Colourful World', 'Electricity', 'Magnetic Effects of Electric Current', 'Sources of Energy', 'Our Environment', 'Sustainable Management of Natural Resources'],
      'Social Science (History)': ['The Rise of Nationalism in Europe', 'Nationalism in India', 'The Making of a Global World', 'The Age of Industrialisation', 'Print Culture and the Modern World'],
      'Social Science (Geography)': ['Resources and Development', 'Forest and Wildlife Resources', 'Water Resources', 'Agriculture', 'Minerals and Energy Resources', 'Manufacturing Industries', 'Lifelines of National Economy'],
      'Social Science (Civics)': ['Power Sharing', 'Federalism', 'Democracy and Diversity', 'Gender, Religion and Caste', 'Popular Struggles and Movements', 'Political Parties', 'Outcomes of Democracy', 'Challenges to Democracy'],
      'Social Science (Economics)': ['Development', 'Sectors of the Indian Economy', 'Money and Credit', 'Globalisation and the Indian Economy', 'Consumer Rights'],
      'English': ['A Letter to God', 'Dust of Snow', 'Fire and Ice', 'Nelson Mandela: Long Walk to Freedom', 'A Tiger in the Zoo', 'Two Stories about Flying', 'How to Tell Wild Animals', 'The Ball Poem', 'From the Diary of Anne Frank', 'Amanda', 'The Hundred Dresses - I', 'The Hundred Dresses - II', 'Animals', 'Glimpses of India', 'The Trees', 'Mijbil the Otter', 'Fog', 'Madam Rides the Bus', 'The Tale of Custard the Dragon', 'The Sermon at Benares', 'For Anne Gregory', 'The Proposal'],
      'Hindi': ['Surdas Ke Pad', 'Ram-Lakshman-Parashuram Samvad', 'Savaiya Aur Kavitt', 'Atmakathya', 'Utsah, Aat Nahi Rahi Hai', 'Yeh Danturit Muskan, Fasal', 'Chhaya Mat Chhoona', 'Kanyadaan', 'Sangatkar', 'Netaji Ka Chashma', 'Balgobin Bhagat', 'Lakhnavi Andaz', 'Manviya Karuna Ki Divya Chamak', 'Ek Kahani Yeh Bhi', 'Stri Shiksha Ke Virodhi Kutarko Ka Khandan', 'Naubatkhane Mein Ibadat', 'Sanskriti'],
      'IT/Computer (Optional)': ['Digital Documentation (Advanced)', 'Electronic Spreadsheet (Advanced)', 'Database Management System', 'Web Applications and Security']
    }
  },
  11: {
    subjects: {
      'Physics': ['Physical World', 'Units and Measurements', 'Motion in a Straight Line', 'Motion in a Plane', 'Laws of Motion', 'Work, Energy and Power', 'System of Particles and Rotational Motion', 'Gravitation', 'Mechanical Properties of Solids', 'Mechanical Properties of Fluids', 'Thermal Properties of Matter', 'Thermodynamics', 'Kinetic Theory', 'Oscillations', 'Waves'],
      'Chemistry': ['Some Basic Concepts of Chemistry', 'Structure of Atom', 'Classification of Elements and Periodicity in Properties', 'Chemical Bonding and Molecular Structure', 'States of Matter', 'Thermodynamics', 'Equilibrium', 'Redox Reactions', 'Hydrogen', 'The s-Block Elements', 'The p-Block Elements', 'Organic Chemistry - Some Basic Principles and Techniques', 'Hydrocarbons', 'Environmental Chemistry'],
      'Biology': ['The Living World', 'Biological Classification', 'Plant Kingdom', 'Animal Kingdom', 'Morphology of Flowering Plants', 'Anatomy of Flowering Plants', 'Structural Organisation in Animals', 'Cell: The Unit of Life', 'Biomolecules', 'Cell Cycle and Cell Division', 'Transport in Plants', 'Mineral Nutrition', 'Photosynthesis in Higher Plants', 'Respiration in Plants', 'Plant Growth and Development', 'Digestion and Absorption', 'Breathing and Exchange of Gases', 'Body Fluids and Circulation', 'Excretory Products and their Elimination', 'Locomotion and Movement', 'Neural Control and Coordination', 'Chemical Coordination and Integration'],
      'Mathematics': ['Sets', 'Relations and Functions', 'Trigonometric Functions', 'Principle of Mathematical Induction', 'Complex Numbers and Quadratic Equations', 'Linear Inequalities', 'Permutations and Combinations', 'Binomial Theorem', 'Sequences and Series', 'Straight Lines', 'Conic Sections', 'Introduction to Three Dimensional Geometry', 'Limits and Derivatives', 'Mathematical Reasoning', 'Statistics', 'Probability'],
      'English': ['The Portrait of a Lady', 'A Photograph', 'We\'re Not Afraid to Die... if We Can All Be Together', 'Discovering Tut: the Saga Continues', 'The Laburnum Top', 'Landscape of the Soul', 'The Voice of the Rain', 'The Ailing Planet: the Green Movement\'s Role', 'Childhood', 'The Adventure', 'Silk Road', 'Father to Son'],
      'Computer Science': ['Computer Systems and Organisation', 'Computational Thinking and Programming - 1', 'Society, Law and Ethics'],
      'Physical Education': ['Changing Trends & Career in Physical Education', 'Olympic Value Education', 'Physical Fitness, Wellness and Lifestyle', 'Physical Education & Sports for CWSN', 'Yoga', 'Physical Activity & Leadership Training', 'Test, Measurement & Evaluation', 'Fundamentals of Anatomy, Physiology & Kinesiology in Sports', 'Psychology & Sports', 'Training and Doping in Sports'],
      'Accountancy': ['Introduction to Accounting', 'Theory Base of Accounting', 'Recording of Transactions - I', 'Recording of Transactions - II', 'Bank Reconciliation Statement', 'Trial Balance and Rectification of Errors', 'Depreciation, Provisions and Reserves', 'Bill of Exchange', 'Financial Statements - I', 'Financial Statements - II', 'Accounts from Incomplete Records', 'Applications of Computers in Accounting', 'Computerised Accounting System'],
      'Business Studies': ['Business, Trade and Commerce', 'Forms of Business Organisation', 'Private, Public and Global Enterprises', 'Business Services', 'Emerging Modes of Business', 'Social Responsibilities of Business and Business Ethics', 'Formation of a Company', 'Sources of Business Finance', 'Small Business and Enterprises', 'Internal Trade', 'International Business'],
      'Economics': ['Introduction to Microeconomics', 'Consumer\'s Equilibrium and Demand', 'Producer Behaviour and Supply', 'Forms of Market and Price Determination under Perfect Competition with simple applications', 'Statistical Tools and Interpretation', 'Collection, Organisation and Presentation of Data'],
      'History': ['From the Beginning of Time', 'Writing and City Life', 'An Empire Across Three Continents', 'The Central Islamic Lands', 'Nomadic Empires', 'The Three Orders', 'Changing Cultural Traditions', 'Confrontation of Cultures', 'The Industrial Revolution', 'Displacing Indigenous Peoples', 'Paths to Modernisation'],
      'Geography': ['Geography as a Discipline', 'The Origin and Evolution of the Earth', 'Interior of the Earth', 'Distribution of Oceans and Continents', 'Minerals and Rocks', 'Geomorphic Processes', 'Landforms and their Evolution', 'Composition and Structure of Atmosphere', 'Solar Radiation, Heat Balance and Temperature', 'Atmospheric Circulation and Weather Systems', 'Water in the Atmosphere', 'World Climate and Climate Change', 'Water (Oceans)', 'Movements of Ocean Water', 'Life on the Earth', 'Biodiversity and Conservation'],
      'Political Science': ['Constitution: Why and How?', 'Rights in the Indian Constitution', 'Election and Representation', 'Executive', 'Legislature', 'Judiciary', 'Federalism', 'Local Governments', 'Constitution as a Living Document', 'The Philosophy of the Constitution', 'Political Theory: An Introduction', 'Freedom', 'Equality', 'Social Justice', 'Rights', 'Citizenship', 'Nationalism', 'Secularism', 'Peace', 'Development'],
      'Sociology': ['Sociology and Society', 'Terms, Concepts and their Use in Sociology', 'Understanding Social Institutions', 'Culture and Socialisation', 'Doing Sociology: Research Methods', 'Social Structure, Stratification and Social Processes in Society', 'Social Change and Social Order in Rural and Urban Society', 'Environment and Society', 'Introducing Western Sociologists', 'Indian Sociologists'],
      'Psychology': ['What is Psychology?', 'Methods of Enquiry in Psychology', 'The Bases of Human Behaviour', 'Human Development', 'Sensory, Attentional and Perceptual Processes', 'Learning', 'Human Memory', 'Thinking', 'Motivation and Emotion']
    }
  },
  12: {
    subjects: {
      'Physics': ['Electric Charges and Fields', 'Electrostatic Potential and Capacitance', 'Current Electricity', 'Moving Charges and Magnetism', 'Magnetism and Matter', 'Electromagnetic Induction', 'Alternating Current', 'Electromagnetic Waves', 'Ray Optics and Optical Instruments', 'Wave Optics', 'Dual Nature of Radiation and Matter', 'Atoms', 'Nuclei', 'Semiconductor Electronics'],
      'Chemistry': ['The Solid State', 'Solutions', 'Electrochemistry', 'Chemical Kinetics', 'Surface Chemistry', 'General Principles and Processes of Isolation of Elements', 'The p-Block Elements', 'The d-and f-Block Elements', 'Coordination Compounds', 'Haloalkanes and Haloarenes', 'Alcohols Phenols and Ethers', 'Aldehydes Ketones and Carboxylic Acids', 'Amines', 'Biomolecules', 'Polymers', 'Chemistry in Everyday Life'],
      'Biology': ['Reproduction in Organisms', 'Sexual Reproduction in Flowering Plants', 'Human Reproduction', 'Reproductive Health', 'Principles of Inheritance and Variation', 'Molecular Basis of Inheritance', 'Evolution', 'Human Health and Disease', 'Strategies for Enhancement in Food Production', 'Microbes in Human Welfare', 'Biotechnology - Principles and Processes', 'Biotechnology and its Applications', 'Organisms and Populations', 'Ecosystem', 'Biodiversity and Conservation', 'Environmental Issues'],
      'Mathematics': ['Relations and Functions', 'Inverse Trigonometric Functions', 'Matrices', 'Determinants', 'Continuity and Differentiability', 'Application of Derivatives', 'Integrals', 'Application of Integrals', 'Differential Equations', 'Vector Algebra', 'Three Dimensional Geometry', 'Linear Programming', 'Probability'],
      'English': ['The Last Lesson', 'My Mother at Sixty-six', 'Lost Spring', 'An Elementary School Classroom in a Slum', 'Deep Water', 'Keeping Quiet', 'The Rattrap', 'A Thing of Beauty', 'Indigo', 'A Roadside Stand', 'Poets and Pancakes', 'Aunt Jennifer\'s Tigers', 'The Interview', 'Going Places', 'The Third Level', 'The Tiger King', 'Journey to the end of the Earth', 'The Enemy', 'Should Wizard hit Mommy', 'On the face of It', 'Evans Tries an O-level', 'Memories of Childhood'],
      'Computer Science': ['Computational Thinking and Programming - 2', 'Computer Networks', 'Database Management'],
      'Physical Education': ['Planning in Sports', 'Sports & Nutrition', 'Yoga & Lifestyle', 'Physical Education & Sports for CWSN', 'Children & Women in Sports', 'Test & Measurement in Sports', 'Physiology & Injuries in Sports', 'Biomechanics & Sports', 'Psychology & Sports', 'Training in Sports'],
      'Accountancy': ['Accounting for Not-for-Profit Organisation', 'Accounting for Partnership: Basic Concepts', 'Reconstitution of a Partnership Firm - Admission of a Partner', 'Reconstitution of a Partnership Firm - Retirement/Death of a Partner', 'Dissolution of Partnership Firm', 'Accounting for Share Capital', 'Issue and Redemption of Debentures', 'Financial Statements of a Company', 'Analysis of Financial Statements', 'Accounting Ratios', 'Cash Flow Statement'],
      'Business Studies': ['Nature and Significance of Management', 'Principles of Management', 'Business Environment', 'Planning', 'Organising', 'Staffing', 'Directing', 'Controlling', 'Financial Management', 'Financial Markets', 'Marketing', 'Consumer Protection'],
      'Economics': ['National Income and Related Aggregates', 'Money and Banking', 'Determination of Income and Employment', 'Government Budget and the Economy', 'Balance of Payments', 'Development Experience (1947-90) and Economic Reforms since 1991', 'Current Challenges facing Indian Economy', 'Development Experience of India - A Comparison with Neighbours'],
      'History': ['Bricks, Beads and Bones', 'Kings, Farmers and Towns', 'Kinship, Caste and Class', 'Thinkers, Beliefs and Buildings', 'Through the Eyes of Travellers', 'Bhakti-Sufi Traditions', 'An Imperial Capital: Vijayanagara', 'Peasants, Zamindars and the State', 'Kings and Chronicles', 'Colonialism and the Countryside', 'Rebels and the Raj', 'Colonial Cities', 'Mahatma Gandhi and the Nationalist Movement', 'Understanding Partition', 'Framing the Constitution'],
      'Geography': ['Human Geography Nature and Scope', 'The World Population Distribution, Density and Growth', 'Population Composition', 'Human Development', 'Primary Activities', 'Secondary Activities', 'Tertiary and Quaternary Activities', 'Transport and Communication', 'International Trade', 'Human Settlements', 'Population: Distribution, Density, Growth and Composition', 'Migration: Types, Causes and Consequences', 'Human Development (India)', 'Human Settlements (India)', 'Land Resources and Agriculture', 'Water Resources', 'Mineral and Energy Resources', 'Manufacturing Industries (India)', 'Planning and Sustainable Development in Indian Context', 'Transport and Communication (India)', 'International Trade (India)', 'Geographical Perspective on Selected Issues and Problems'],
      'Political Science': ['The Cold War Era', 'The End of Bipolarity', 'US Hegemony in World Politics', 'Alternative Centres of Power', 'Contemporary South Asia', 'International Organisations', 'Security in the Contemporary World', 'Environment and Natural Resources', 'Globalisation', 'Challenges of Nation Building', 'Era of One Party Dominance', 'Politics of Planned Development', 'India\'s External Relations', 'Challenges to and Restoration of the Congress System', 'The Crisis of Democratic Order', 'Rise of Popular Movements', 'Regional Aspirations', 'Recent Developments in Indian Politics'],
      'Sociology': ['Introducing Indian Society', 'The Demographic Structure of the Indian Society', 'Social Institutions: Continuity and Change', 'The Market as a Social Institution', 'Patterns of Social Inequality and Exclusion', 'The Challenges of Cultural Diversity', 'Structural Change', 'Cultural Change', 'The Story of Indian Democracy', 'Change and Development in Rural Society', 'Change and Development in Industrial Society', 'Social Movements'],
      'Psychology': ['Variations in Psychological Attributes', 'Self and Personality', 'Meeting Life Challenges', 'Psychological Disorders', 'Therapeutic Approaches', 'Attitude and Social Cognition', 'Social Influence and Group Processes', 'Psychology and Life', 'Developing Psychological Skills']
    }
  }
};

const getSubjectColor = (subjectName) => {
  const colors = {
    'Mathematics': '#4F46E5', // Indigo
    'Science': '#10B981', // Emerald
    'Physics': '#10B981',
    'Chemistry': '#06B6D4', // Cyan
    'Biology': '#84CC16', // Lime
    'English': '#EC4899', // Pink
    'Hindi': '#F59E0B', // Amber
    'Sanskrit': '#D97706', // Dark Amber
    'EVS (Environmental Studies)': '#22C55E', // Green
    'Social Science (History)': '#8B5CF6', // Violet
    'Social Science (Geography)': '#0EA5E9', // Light Blue
    'Social Science (Civics)': '#6366F1', // Indigo
    'Social Science (Economics)': '#F43F5E', // Rose
    'History': '#8B5CF6',
    'Geography': '#0EA5E9',
    'Political Science': '#6366F1',
    'Economics': '#F43F5E',
    'Sociology': '#9333EA',
    'Psychology': '#A855F7',
    'Accountancy': '#3B82F6', // Blue
    'Business Studies': '#14B8A6', // Teal
    'Computer Science': '#64748B', // Slate
    'IT/Computer (Optional)': '#64748B',
    'Physical Education': '#F97316', // Orange
  };
  return colors[subjectName] || '#6B7280'; // Default gray
};

const getSubjectIcon = (subjectName) => {
  const icons = {
    'Mathematics': 'bi-calculator',
    'Science': 'bi-flask',
    'Physics': 'bi-magnet',
    'Chemistry': 'bi-virus',
    'Biology': 'bi-tree',
    'English': 'bi-translate',
    'Hindi': 'bi-file-earmark-text',
    'Sanskrit': 'bi-book',
    'EVS (Environmental Studies)': 'bi-globe-americas',
    'Social Science (History)': 'bi-hourglass-split',
    'Social Science (Geography)': 'bi-globe',
    'Social Science (Civics)': 'bi-bank',
    'Social Science (Economics)': 'bi-graph-up',
    'History': 'bi-hourglass-split',
    'Geography': 'bi-globe',
    'Political Science': 'bi-bank',
    'Economics': 'bi-graph-up',
    'Sociology': 'bi-people',
    'Psychology': 'bi-brain',
    'Accountancy': 'bi-journal-check',
    'Business Studies': 'bi-briefcase',
    'Computer Science': 'bi-pc-display',
    'IT/Computer (Optional)': 'bi-laptop',
    'Physical Education': 'bi-bicycle',
  };
  return icons[subjectName] || 'bi-journal';
};

async function seedNCERT() {
  console.log('Starting NCERT Syllabus Seeding...');
  
  try {
    for (let grade = 1; grade <= 12; grade++) {
      const classId = `class-${grade}`;
      const className = `Class ${grade}`;
      
      console.log(`\nProcessing ${className}...`);
      
      // 1. Seed Class
      const classRef = db.collection('classes').doc(classId);
      const classDoc = await classRef.get();
      
      if (!classDoc.exists) {
        await classRef.set({
          id: classId,
          name: className,
          grade: grade,
          order: grade,
          createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        console.log(`✓ Created ${className}`);
      } else {
        console.log(`- ${className} already exists`);
      }
      
      const subjects = syllabusData[grade].subjects;
      let subjectOrder = 1;
      
      for (const [subjectName, chapters] of Object.entries(subjects)) {
        const subjectId = `subj-${grade}-${subjectName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
        
        // 2. Seed Subject
        const subjectRef = db.collection('subjects').doc(subjectId);
        const subjectDoc = await subjectRef.get();
        
        if (!subjectDoc.exists) {
          await subjectRef.set({
            id: subjectId,
            name: subjectName,
            classId: classId,
            classGrade: grade,
            icon: getSubjectIcon(subjectName),
            color: getSubjectColor(subjectName),
            order: subjectOrder,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
          });
          console.log(`  ✓ Created Subject: ${subjectName}`);
        }
        
        subjectOrder++;
        
        // 3. Seed Chapters
        const batch = db.batch();
        let chapterCount = 0;
        let chapterOrder = 1;
        
        for (const chapterTitle of chapters) {
          const chapterId = `chap-${grade}-${subjectName.toLowerCase().substring(0, 3)}-${chapterOrder}`;
          const chapterRef = db.collection('chapters').doc(chapterId);
          
          // Check if exists first to avoid unnecessary writes, though set with merge works too.
          // Since it's a seed script, setting with merge is idempotent.
          batch.set(chapterRef, {
            id: chapterId,
            title: chapterTitle,
            subjectId: subjectId,
            classId: classId,
            classGrade: grade,
            order: chapterOrder,
            description: '',
            createdAt: admin.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
          
          chapterOrder++;
          chapterCount++;
          
          // Firestore batch limit is 500
          if (chapterCount >= 400) {
            await batch.commit();
            chapterCount = 0;
          }
        }
        
        if (chapterCount > 0) {
          await batch.commit();
        }
        
        console.log(`    ✓ Seeded ${chapters.length} chapters for ${subjectName}`);
      }
    }
    
    console.log('\nNCERT Syllabus Seeding Completed Successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error during seeding:', error);
    process.exit(1);
  }
}

seedNCERT();
