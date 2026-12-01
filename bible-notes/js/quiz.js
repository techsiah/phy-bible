/* A short multiple-choice check for each day's Gospel reading.
   `answer` is the correct option text; the options are shuffled when shown,
   so the correct choice never sits in a predictable position. */

export const QUIZ_REWARDS = [1, 3, 5, 10]; // Correct answers: 0, 1, 2, 3.

export const QUIZZES = {
  1: [
    { q: 'According to John, what was in the beginning?', answer: 'The Word', options: ['The Law', 'The Word', 'The Temple', 'The Prophets'] },
    { q: 'What did the Word become?', answer: 'Flesh', options: ['A prophet', 'A king', 'Flesh', 'A servant'] },
    { q: 'What did the Word bring that shines in the darkness?', answer: 'Life and light', options: ['Wealth and power', 'Life and light', 'Wisdom and law', 'Peace and victory'] }
  ],
  2: [
    { q: 'Which angel was sent to Mary in Nazareth?', answer: 'Gabriel', options: ['Michael', 'Gabriel', 'Raphael', 'Uriel'] },
    { q: 'What name did the angel give for Mary’s son?', answer: 'Jesus', options: ['Emmanuel', 'John', 'Jesus', 'Joseph'] },
    { q: 'How did Mary answer the angel?', answer: '“Behold, I am the handmaid of the Lord.”', options: ['“I cannot do this.”', '“Let me ask Joseph first.”', '“Behold, I am the handmaid of the Lord.”', '“I will tell the priests.”'] }
  ],
  3: [
    { q: 'Whom did Mary visit in the hill country?', answer: 'Elizabeth', options: ['Anna', 'Martha', 'Elizabeth', 'Mary Magdalene'] },
    { q: 'What happened when Elizabeth heard Mary’s greeting?', answer: 'The infant leaped in her womb', options: ['The house shook', 'The infant leaped in her womb', 'A dove appeared', 'Zechariah spoke'] },
    { q: 'What does Mary say her soul does?', answer: 'Magnifies the Lord', options: ['Fears the Lord', 'Seeks the Lord', 'Magnifies the Lord', 'Waits for the Lord'] }
  ],
  4: [
    { q: 'Why did Joseph plan to send Mary away quietly?', answer: 'He was just and did not want to shame her', options: ['He did not love her', 'He was afraid of Herod', 'He was just and did not want to shame her', 'An angel told him to'] },
    { q: 'What name did the angel tell Joseph to give the child?', answer: 'Jesus', options: ['Emmanuel', 'Jesus', 'John', 'David'] },
    { q: 'What does “Emmanuel” mean?', answer: 'God is with us', options: ['God saves', 'King of kings', 'God is with us', 'Prince of peace'] }
  ],
  5: [
    { q: 'Whose decree sent people to be enrolled?', answer: 'Caesar Augustus', options: ['Herod', 'Caesar Augustus', 'Quirinius', 'Tiberius'] },
    { q: 'To which city did Joseph and Mary travel?', answer: 'Bethlehem', options: ['Nazareth', 'Jerusalem', 'Bethlehem', 'Cana'] },
    { q: 'Where did Mary lay the newborn Jesus?', answer: 'In a manger', options: ['In a palace', 'In a temple', 'In a manger', 'In a boat'] }
  ],
  6: [
    { q: 'What were the shepherds doing when the angel appeared?', answer: 'Keeping watch over their flock by night', options: ['Sleeping in the fields', 'Praying in the temple', 'Keeping watch over their flock by night', 'Travelling to Bethlehem'] },
    { q: 'What sign did the angel give the shepherds?', answer: 'An infant wrapped in swaddling clothes and lying in a manger', options: ['A star over the house', 'An infant wrapped in swaddling clothes and lying in a manger', 'A dove from heaven', 'A voice in the temple'] },
    { q: 'What did the heavenly army say?', answer: 'Glory to God in the highest', options: ['Peace to the temple', 'Glory to God in the highest', 'The King is born', 'Repent and believe'] }
  ],
  7: [
    { q: 'Who took the child Jesus into his arms in the temple?', answer: 'Simeon', options: ['Simeon', 'Zechariah', 'Joseph', 'Anna'] },
    { q: 'What did Simeon call Jesus?', answer: 'A light of revelation to the nations', options: ['The new Moses', 'A light of revelation to the nations', 'The king of Israel', 'The greatest prophet'] },
    { q: 'Who was the prophetess in the temple?', answer: 'Anna', options: ['Elizabeth', 'Anna', 'Mary', 'Joanna'] }
  ],
  8: [
    { q: 'Where did the Magi come from?', answer: 'The east', options: ['The north', 'The east', 'Egypt', 'Rome'] },
    { q: 'What gifts did the Magi offer?', answer: 'Gold, frankincense, and myrrh', options: ['Bread, wine, and oil', 'Gold, frankincense, and myrrh', 'Silver, silk, and spices', 'Gold, silver, and bronze'] },
    { q: 'Why did the Magi return by another way?', answer: 'They were warned in a dream not to return to Herod', options: ['They were lost', 'They feared the star', 'They were warned in a dream not to return to Herod', 'They wanted to see Nazareth'] }
  ],
  9: [
    { q: 'How old was Jesus when he stayed behind in Jerusalem?', answer: 'Twelve', options: ['Ten', 'Twelve', 'Seven', 'Fifteen'] },
    { q: 'Where did his parents find him?', answer: 'In the temple, among the doctors', options: ['In the marketplace', 'In the temple, among the doctors', 'At the inn', 'On the road to Nazareth'] },
    { q: 'What did Jesus say he must be about?', answer: 'His Father’s things', options: ['The Passover feast', 'His Father’s things', 'His family’s trade', 'The journey home'] }
  ],
  10: [
    { q: 'Who baptized Jesus?', answer: 'John', options: ['Peter', 'John', 'Andrew', 'Philip'] },
    { q: 'What descended on Jesus like a dove?', answer: 'The Spirit of God', options: ['A cloud', 'Fire', 'The Spirit of God', 'A voice'] },
    { q: 'What did the voice from heaven say?', answer: '“This is my beloved Son, in whom I am well pleased.”', options: ['“Repent, the kingdom is near.”', '“This is my beloved Son, in whom I am well pleased.”', '“This is the prophet of God.”', '“Go and teach all nations.”'] }
  ],
  11: [
    { q: 'How long did Jesus fast in the desert?', answer: 'Forty days and forty nights', options: ['Three days', 'Forty days and forty nights', 'Seven days', 'Thirty days'] },
    { q: 'What did the devil first ask Jesus to do?', answer: 'Turn stones into bread', options: ['Turn stones into bread', 'Cast himself from the temple', 'Worship him', 'Summon angels'] },
    { q: 'How did Jesus answer the devil?', answer: 'With Scripture', options: ['With silence', 'With a miracle', 'With Scripture', 'With a prayer'] }
  ],
  12: [
    { q: 'Whose boat did Jesus get into to teach the crowd?', answer: 'Simon’s', options: ['James’s', 'Simon’s', 'John’s', 'Andrew’s'] },
    { q: 'What did Jesus tell Simon after teaching?', answer: 'Lead into deep water and release the nets', options: ['Return to shore', 'Wash the nets again', 'Lead into deep water and release the nets', 'Sail to the other side'] },
    { q: 'What did Jesus say Simon would catch from now on?', answer: 'Men', options: ['Fish', 'Men', 'Pearls', 'Storms'] }
  ],
  13: [
    { q: 'At what event did Jesus perform his first sign in Cana?', answer: 'A wedding', options: ['A funeral', 'A wedding', 'A Passover feast', 'A baptism'] },
    { q: 'What did Jesus turn the water into?', answer: 'Wine', options: ['Oil', 'Wine', 'Honey', 'Milk'] },
    { q: 'How many stone water jars were there?', answer: 'Six', options: ['Two', 'Four', 'Six', 'Twelve'] }
  ],
  14: [
    { q: 'Where did Jesus sit to teach the Beatitudes?', answer: 'On a mountain', options: ['In a boat', 'On a mountain', 'In the temple', 'In a house'] },
    { q: 'Who will see God, according to Jesus?', answer: 'The pure in heart', options: ['The rich', 'The pure in heart', 'The powerful', 'The wise'] },
    { q: 'Who will be called sons of God?', answer: 'The peacemakers', options: ['The merchants', 'The scholars', 'The peacemakers', 'The kings'] }
  ],
  15: [
    { q: 'How does Jesus teach us to begin the prayer?', answer: 'Our Father, who is in heaven', options: ['O Lord of hosts', 'Our Father, who is in heaven', 'Holy God', 'My God and my King'] },
    { q: 'What do we ask for each day?', answer: 'Our life-sustaining bread', options: ['A long life', 'Our life-sustaining bread', 'Great wealth', 'A new temple'] },
    { q: 'How does Jesus say we should forgive?', answer: 'As we also forgive our debtors', options: ['Only after they apologize', 'As we also forgive our debtors', 'Only seven times', 'Only if they deserve it'] }
  ],
  16: [
    { q: 'Where was Jesus during the storm?', answer: 'Asleep in the stern of the boat', options: ['Praying on the mountain', 'Asleep in the stern of the boat', 'Teaching the crowd', 'Walking on the shore'] },
    { q: 'What did Jesus say to the sea?', answer: '“Silence. Be stilled.”', options: ['“Rise and flow.”', '“Silence. Be stilled.”', '“Peace to this house.”', '“Come out of him.”'] },
    { q: 'What did the disciples wonder after the calm?', answer: 'Who is this, that wind and sea obey him?', options: ['Where is the food?', 'Who is this, that wind and sea obey him?', 'Why are we here?', 'How will we reach shore?'] }
  ],
  17: [
    { q: 'How many men sat down to eat?', answer: 'About five thousand', options: ['About three thousand', 'About five thousand', 'About twelve hundred', 'About one hundred'] },
    { q: 'What did the boy have?', answer: 'Five barley loaves and two fish', options: ['Bread and wine', 'Five barley loaves and two fish', 'Twelve loaves', 'Fish and honey'] },
    { q: 'How many baskets of fragments were left over?', answer: 'Twelve', options: ['Seven', 'Twelve', 'Five', 'Two'] }
  ],
  18: [
    { q: 'Who did people say Jesus was?', answer: 'John the Baptist, Elijah, Jeremiah, or one of the prophets', options: ['The Messiah only', 'John the Baptist, Elijah, Jeremiah, or one of the prophets', 'A Roman king', 'A scribe'] },
    { q: 'What did Peter say?', answer: 'You are the Christ, the Son of the living God', options: ['You are a great prophet', 'You are the Christ, the Son of the living God', 'You are Elijah', 'You are the king of Israel'] },
    { q: 'What did Jesus say he would build on Peter?', answer: 'His Church', options: ['A temple', 'His Church', 'A kingdom', 'A city'] }
  ],
  19: [
    { q: 'Which disciples went up the mountain with Jesus?', answer: 'Peter, James, and John', options: ['Peter, Andrew, and Philip', 'Peter, James, and John', 'James, John, and Matthew', 'Peter, James, and Andrew'] },
    { q: 'Who appeared with Jesus on the mountain?', answer: 'Moses and Elijah', options: ['Abraham and Isaac', 'Moses and Elijah', 'David and Solomon', 'Isaiah and Jeremiah'] },
    { q: 'What did the voice from the cloud say?', answer: '“This is my beloved Son. Listen to him.”', options: ['“This is my servant.”', '“This is my beloved Son. Listen to him.”', '“Go and preach.”', '“You are the Christ.”'] }
  ],
  20: [
    { q: 'How long had Lazarus been in the tomb when Jesus arrived?', answer: 'Four days', options: ['One day', 'Four days', 'Three days', 'Seven days'] },
    { q: 'Which of Lazarus’s sisters met Jesus first?', answer: 'Martha', options: ['Mary', 'Martha', 'Joanna', 'Salome'] },
    { q: 'What did Jesus cry out?', answer: '“Lazarus, come out.”', options: ['“Arise, my friend.”', '“Lazarus, come out.”', '“Come, follow me.”', '“Wake up, Lazarus.”'] }
  ],
  21: [
    { q: 'What did Jesus say over the bread?', answer: '“This is my body, which is given for you.”', options: ['“This is the bread of life.”', '“This is my body, which is given for you.”', '“Take and eat; remember the Exodus.”', '“This is the new covenant.”'] },
    { q: 'What did Jesus say the chalice was?', answer: 'The new covenant in his blood', options: ['The wine of the kingdom', 'The new covenant in his blood', 'The cup of blessing', 'The blood of the Passover lamb'] },
    { q: 'What did Jesus say to do in memory of him?', answer: 'Do this as a commemoration of me', options: ['Keep the feast yearly', 'Do this as a commemoration of me', 'Wash one another’s feet', 'Fast forty days'] }
  ],
  22: [
    { q: 'What did Jesus say about those who crucified him?', answer: '“Father, forgive them. For they know not what they do.”', options: ['“Let this cup pass from me.”', '“Father, forgive them. For they know not what they do.”', '“Why have you forsaken me?”', '“Into your hands I commend my spirit.”'] },
    { q: 'What happened to the veil of the temple?', answer: 'It was torn down the middle', options: ['It was lit with fire', 'It was torn down the middle', 'It fell to the ground', 'It was carried away'] },
    { q: 'What did Jesus say before he expired?', answer: '“Father, into your hands I commend my spirit.”', options: ['“It is finished.”', '“I thirst.”', '“Father, into your hands I commend my spirit.”', '“Behold your mother.”'] }
  ],
  23: [
    { q: 'What did the women find at the tomb?', answer: 'The stone rolled back and the body gone', options: ['The tomb sealed and guarded', 'The stone rolled back and the body gone', 'The body still there', 'A crowd waiting'] },
    { q: 'What did the two men in shining apparel say?', answer: '“He is not here, for he has risen.”', options: ['“He is sleeping.”', '“He is not here, for he has risen.”', '“Go tell Herod.”', '“He has been taken away.”'] },
    { q: 'Which apostle ran to the tomb?', answer: 'Peter', options: ['John', 'Peter', 'Thomas', 'Andrew'] }
  ],
  24: [
    { q: 'Where did the eleven disciples meet Jesus?', answer: 'On a mountain in Galilee', options: ['In Jerusalem', 'On a mountain in Galilee', 'By the Jordan', 'In Bethany'] },
    { q: 'What did Jesus say had been given to him?', answer: 'All authority in heaven and on earth', options: ['The keys of the kingdom', 'All authority in heaven and on earth', 'The throne of David', 'The judgment of nations'] },
    { q: 'What did Jesus promise at the end?', answer: '“I am with you always, even to the consummation of the age.”', options: ['“I will send the Spirit soon.”', '“I am with you always, even to the consummation of the age.”', '“You will suffer for my name.”', '“The kingdom is at hand.”'] }
  ],
  25: [
    { q: 'Why was Jesus laid in a manger?', answer: 'There was no room for them at the inn', options: ['The inn was too small', 'There was no room for them at the inn', 'Mary preferred it', 'The shepherds asked'] },
    { q: 'What did the angel call Jesus?', answer: 'A Savior, Christ the Lord', options: ['The King of Israel', 'A Savior, Christ the Lord', 'The Prince of Peace', 'The Son of David'] },
    { q: 'What did Mary do with all these words?', answer: 'Pondered them in her heart', options: ['Wrote them down', 'Pondered them in her heart', 'Told the priests', 'Spoke them aloud'] }
  ]
};
