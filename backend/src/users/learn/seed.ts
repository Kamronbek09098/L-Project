import { CourseLesson, CourseUnit, type Exercise } from './entities/course.entity.js';
import { ContentItem, ContentType, type ContentWord, GrammarTopic, type GrammarBody } from './entities/library.entity.js';
import { CommunityGroup } from './entities/social.entity.js';

// [gap ___ bilan, variantlar, to'g'ri javob tartibi, o'zbekcha ma'nosi]
type Row = [string, string[], number, string];
type LessonSeed = [string, string, Row[]];

const PROMPT = "Bo'sh joyni to'ldiring";
const ex = (rows: Row[]): Exercise[] => rows.map(([sentence, options, answer, uz]) => ({ prompt: PROMPT, sentence, options, answer, uz }));

const UNITS: { title: string; description: string; level: string; grammar: string; lessons: LessonSeed[] }[] = [
  {
    title: 'Tanishuv', description: "Salomlashish, o'zingiz va oilangiz haqida gapirish", level: 'A2', grammar: 'present-simple',
    lessons: [
      ['Salomlashish', 'wave', [
        ['Nice to ___ you!', ['meet', 'meeting', 'met', 'meets'], 0, 'Tanishganimdan xursandman!'],
        ['How ___ you today?', ['is', 'are', 'am', 'be'], 1, 'Bugun qalaysiz?'],
        ['Good ___! See you tomorrow.', ['night', 'morning', 'day', 'week'], 0, 'Xayrli tun! Ertaga ko‘rishguncha.'],
        ['My name ___ Aziz.', ['are', 'am', 'is', 'be'], 2, 'Mening ismim Aziz.'],
      ]],
      ['O‘zim haqimda', 'pencil', [
        ['I ___ twenty-two years old.', ['have', 'am', 'is', 'do'], 1, 'Men yigirma ikki yoshdaman.'],
        ['I ___ in Tashkent.', ['live', 'lives', 'living', 'lived'], 0, 'Men Toshkentda yashayman.'],
        ['I really ___ football.', ['likes', 'like', 'liking', 'am like'], 1, 'Men futbolni juda yaxshi ko‘raman.'],
        ['I don’t ___ coffee in the evening.', ['drinks', 'drinking', 'drink', 'drank'], 2, 'Kechqurun kofe ichmayman.'],
      ]],
      ['Oila', 'people', [
        ['I have two ___ and one sister.', ['brother', 'brothers', 'brother’s', 'brotheres'], 1, 'Ikkita akam va bitta opam bor.'],
        ['My mother ___ a teacher.', ['are', 'am', 'is', 'be'], 2, 'Onam o‘qituvchi.'],
        ['My father ___ in a bank.', ['work', 'works', 'working', 'is work'], 1, 'Otam bankda ishlaydi.'],
        ['___ you have any children?', ['Are', 'Is', 'Do', 'Does'], 2, 'Farzandlaringiz bormi?'],
      ]],
      ['Kasb', 'brief', [
        ['What do you ___?', ['do', 'make', 'work', 'job'], 0, 'Nima ish qilasiz?'],
        ['She is ___ engineer.', ['a', 'an', 'the', '—'], 1, 'U muhandis.'],
        ['He ___ at a hospital.', ['work', 'works', 'is working at', 'worked'], 1, 'U kasalxonada ishlaydi.'],
        ['I’m a student ___ university.', ['in', 'at', 'on', 'to'], 1, 'Men universitet talabasiman.'],
      ]],
      ['Qayerdansiz?', 'globe', [
        ['Where are you ___?', ['from', 'of', 'in', 'at'], 0, 'Qayerliksiz?'],
        ['I’m from ___.', ['Uzbek', 'Uzbekistan', 'Uzbeks', 'uzbekistan'], 1, 'Men O‘zbekistondanman.'],
        ['___ language do you speak?', ['What', 'Who', 'Where', 'How'], 0, 'Qaysi tilda gaplashasiz?'],
        ['I speak Uzbek and a ___ English.', ['few', 'little', 'many', 'lot'], 1, 'O‘zbekcha va ozgina inglizcha gapiraman.'],
      ]],
      ['Suhbat mashqi', 'mic', [
        ['Hi, I’m Emma. ___ are you?', ['Who', 'How', 'What', 'Where'], 1, 'Salom, men Emma. Qalaysiz?'],
        ['I’m fine, ___ you.', ['thanks', 'thank', 'thanking', 'thanked'], 1, 'Yaxshi, rahmat.'],
        ['What’s ___ name?', ['you', 'your', 'yours', 'you’re'], 1, 'Ismingiz nima?'],
        ['It was nice ___ you!', ['talk', 'talking to', 'talked', 'to talking'], 1, 'Siz bilan gaplashganim yoqimli bo‘ldi!'],
      ]],
    ],
  },
  {
    title: 'Kundalik hayot', description: 'Kun tartibi, uy, ovqat va transport', level: 'A2', grammar: 'present-simple',
    lessons: [
      ['Ertalab', 'house', [
        ['I usually ___ up at seven.', ['get', 'gets', 'getting', 'got'], 0, 'Odatda yettida turaman.'],
        ['She ___ breakfast at eight.', ['have', 'has', 'having', 'haves'], 1, 'U sakkizda nonushta qiladi.'],
        ['I brush my teeth ___ morning.', ['every', 'all', 'each of', 'any'], 0, 'Har tongda tishimni yuvaman.'],
        ['He ___ to work by bus.', ['go', 'goes', 'going', 'gos'], 1, 'U ishga avtobusda boradi.'],
      ]],
      ['Uyda', 'key', [
        ['There ___ three rooms in my flat.', ['is', 'are', 'be', 'am'], 1, 'Kvartiramda uchta xona bor.'],
        ['The kitchen is ___ the living room.', ['next to', 'next', 'near of', 'beside of'], 0, 'Oshxona mehmonxona yonida.'],
        ['I ___ the dishes after dinner.', ['make', 'do', 'clean up of', 'wash up the'], 1, 'Kechki ovqatdan keyin idish yuvaman.'],
        ['Is ___ a balcony?', ['it', 'there', 'they', 'this'], 1, 'Balkon bormi?'],
      ]],
      ['Ovqat', 'star', [
        ['I’d like ___ apple, please.', ['a', 'an', 'some', 'any'], 1, 'Bitta olma bering, iltimos.'],
        ['How ___ sugar do you want?', ['many', 'much', 'lot', 'few'], 1, 'Qancha shakar xohlaysiz?'],
        ['We don’t have ___ milk.', ['some', 'any', 'no', 'a'], 1, 'Bizda sut yo‘q.'],
        ['This soup ___ delicious!', ['taste', 'tastes', 'is taste', 'tasting'], 1, 'Bu sho‘rva juda mazali!'],
      ]],
      ['Transport', 'rocket', [
        ['How do you get ___ work?', ['to', 'at', 'in', 'on'], 0, 'Ishga qanday borasiz?'],
        ['I go ___ foot.', ['by', 'on', 'with', 'in'], 1, 'Piyoda boraman.'],
        ['The metro is ___ than the bus.', ['fast', 'faster', 'fastest', 'more fast'], 1, 'Metro avtobusdan tezroq.'],
        ['___ does the train leave?', ['When', 'Who', 'Which', 'Whose'], 0, 'Poyezd qachon jo‘naydi?'],
      ]],
      ['Dam olish', 'gamepad', [
        ['At weekends I ___ my friends.', ['meet', 'meets', 'meeting', 'am meet'], 0, 'Dam olish kunlari do‘stlarim bilan uchrashaman.'],
        ['She is good ___ chess.', ['in', 'at', 'on', 'for'], 1, 'U shaxmatni yaxshi o‘ynaydi.'],
        ['I ___ watch TV.', ['rarely', 'rare', 'rarer', 'rarest'], 0, 'Men kamdan-kam televizor ko‘raman.'],
        ['Do you like ___?', ['swim', 'swimming', 'swims', 'to swimming'], 1, 'Suzishni yoqtirasizmi?'],
      ]],
      ['Suhbat mashqi', 'mic', [
        ['What do you usually do ___ the evening?', ['at', 'in', 'on', 'by'], 1, 'Kechqurun odatda nima qilasiz?'],
        ['I ___ cook dinner with my mum.', ['often', 'oftenly', 'many', 'much'], 0, 'Ko‘pincha onam bilan kechki ovqat pishiraman.'],
        ['How often ___ you go to the gym?', ['do', 'does', 'are', 'is'], 0, 'Sport zaliga qanchalik tez-tez borasiz?'],
        ['Twice ___ week.', ['a', 'in', 'on', 'per a'], 0, 'Haftada ikki marta.'],
      ]],
    ],
  },
  {
    title: 'Ish va o‘qish', description: 'Ofis, uchrashuvlar, elektron xatlar va o‘qish', level: 'B1', grammar: 'past-simple',
    lessons: [
      ['Ofisda', 'brief', [
        ['Could you ___ me with this report?', ['help', 'helping', 'helped', 'to help'], 0, 'Shu hisobotda yordam bera olasizmi?'],
        ['I’m ___ a new project.', ['working on', 'working at', 'work on', 'worked in'], 0, 'Yangi loyiha ustida ishlayapman.'],
        ['The printer isn’t ___.', ['working', 'work', 'works', 'worked'], 0, 'Printer ishlamayapti.'],
        ['My boss is ___ a meeting.', ['in', 'on', 'at the', 'into'], 0, 'Boshlig‘im yig‘ilishda.'],
      ]],
      ['Uchrashuv', 'people', [
        ['Let’s ___ the meeting to Friday.', ['move', 'moves', 'moving', 'moved'], 0, 'Yig‘ilishni jumaga ko‘chiraylik.'],
        ['I ___ agree with you.', ['complete', 'completely', 'completed', 'completing'], 1, 'Siz bilan to‘liq qo‘shilaman.'],
        ['Yesterday’s meeting ___ two hours.', ['last', 'lasted', 'lasting', 'lasts'], 1, 'Kechagi yig‘ilish ikki soat davom etdi.'],
        ['Can we ___ a decision today?', ['do', 'make', 'take on', 'get'], 1, 'Bugun qaror qabul qila olamizmi?'],
      ]],
      ['Elektron xat', 'pencil', [
        ['I’m writing to ___ about the job.', ['ask', 'asking', 'asked', 'asks'], 0, 'Ish haqida so‘rash uchun yozyapman.'],
        ['Please find the file ___.', ['attached', 'attach', 'attaching', 'attaches'], 0, 'Fayl ilova qilingan.'],
        ['I look forward to ___ from you.', ['hear', 'hearing', 'heard', 'hears'], 1, 'Javobingizni kutaman.'],
        ['I ___ your email yesterday.', ['receive', 'received', 'receiving', 'have receive'], 1, 'Xatingizni kecha oldim.'],
      ]],
      ['Universitet', 'gradcap', [
        ['I ___ economics at university.', ['study', 'learn of', 'teach', 'studies'], 0, 'Universitetda iqtisodiyot o‘qiyman.'],
        ['She ___ her exam last week.', ['pass', 'passed', 'passing', 'has pass'], 1, 'U o‘tgan hafta imtihondan o‘tdi.'],
        ['We had to ___ an essay.', ['write', 'wrote', 'written', 'writing'], 0, 'Biz insho yozishimiz kerak edi.'],
        ['The lecture ___ at nine.', ['begin', 'began', 'begun', 'beginning'], 1, 'Ma’ruza to‘qqizda boshlandi.'],
      ]],
      ['Rejalar', 'target', [
        ['I’m ___ to apply for a master’s.', ['going', 'go', 'goes', 'went'], 0, 'Magistraturaga topshirmoqchiman.'],
        ['I want ___ abroad.', ['study', 'to study', 'studying', 'studied'], 1, 'Chet elda o‘qishni xohlayman.'],
        ['Last year I ___ a lot of English.', ['learn', 'learned', 'learning', 'have learn'], 1, 'O‘tgan yili ko‘p ingliz tili o‘rgandim.'],
        ['My goal is ___ IELTS 7.', ['get', 'to get', 'getting to', 'got'], 1, 'Maqsadim IELTSdan 7 olish.'],
      ]],
      ['Suhbat mashqi', 'mic', [
        ['Tell me about your last ___.', ['job', 'work', 'works', 'jobs of'], 0, 'Oxirgi ishingiz haqida gapirib bering.'],
        ['I ___ there for two years.', ['work', 'worked', 'working', 'have work'], 1, 'U yerda ikki yil ishladim.'],
        ['Why did you ___?', ['leave', 'left', 'leaving', 'leaves'], 0, 'Nega ketdingiz?'],
        ['I wanted a new ___.', ['challenge', 'challenging', 'challenged', 'challenges of'], 0, 'Yangi sinov xohladim.'],
      ]],
    ],
  },
  {
    title: 'Sayohatda muloqot', description: 'Aeroport, mehmonxona, kafe va shahar bo‘ylab', level: 'B1', grammar: 'present-perfect',
    lessons: [
      ['Aeroportda', 'plane', [
        ['Can I see your ___, please?', ['passport', 'passports', 'pass', 'paper'], 0, 'Pasportingizni ko‘rsam bo‘ladimi?'],
        ['Would you like a window or an ___ seat?', ['aisle', 'isle', 'side', 'corridor'], 0, 'Deraza yonimi yoki yo‘lak tomonmi?'],
        ['My flight has been ___.', ['delayed', 'delay', 'delaying', 'late'], 0, 'Reysim kechiktirildi.'],
        ['Where is the ___ gate?', ['boarding', 'board', 'boarded', 'aboard'], 0, 'Chiqish darvozasi qayerda?'],
        ['I have only one ___ bag.', ['carry-on', 'carry', 'carrying', 'on-carry'], 0, 'Faqat bitta qo‘l yukim bor.'],
      ]],
      ['Mehmonxona', 'key', [
        ['I have a ___ under the name Karimov.', ['reservation', 'reserve', 'reserving', 'reserved'], 0, 'Karimov nomiga bron qilganman.'],
        ['What time is ___?', ['check-out', 'check-outing', 'checked out', 'out-check'], 0, 'Chiqib ketish soat nechada?'],
        ['Is breakfast ___?', ['included', 'include', 'including', 'includes'], 0, 'Nonushta narxga kiradimi?'],
        ['The air conditioner ___ working.', ['isn’t', 'doesn’t', 'not', 'aren’t'], 0, 'Konditsioner ishlamayapti.'],
      ]],
      ['Kafeda buyurtma', 'star', [
        ['Could I get a ___ coffee, please?', ['small', 'large', 'cold', 'little'], 0, 'Kichik kofe olsam bo‘ladimi?'],
        ['I’d like it ___ sugar.', ['without', 'no', 'not', 'except'], 0, 'Shakarsiz bo‘lsin.'],
        ['For here or to ___?', ['go', 'take', 'away', 'leave'], 0, 'Shu yerdami yoki olib ketasizmi?'],
        ['Can I have the ___, please?', ['bill', 'count', 'pay', 'check out'], 0, 'Hisobni bersangiz.'],
        ['I have never ___ this cake before.', ['tried', 'try', 'trying', 'tries'], 0, 'Bu tortni hech qachon tatib ko‘rmaganman.'],
        ['Is there anything ___ on the menu?', ['vegetarian', 'vegetable', 'vegan of', 'green'], 0, 'Menyuda vegetarian taom bormi?'],
      ]],
      ['Yo‘l so‘rash', 'pin', [
        ['Excuse me, how do I get ___ the station?', ['to', 'at', 'in', 'for'], 0, 'Kechirasiz, bekatga qanday boraman?'],
        ['Go straight and ___ left.', ['turn', 'turns', 'turning', 'go round'], 0, 'To‘g‘ri yuring va chapga buriling.'],
        ['It’s ___ the bank.', ['opposite', 'opposite of', 'front', 'across of'], 0, 'U bankning qarshisida.'],
        ['Is it far ___ here?', ['from', 'of', 'to', 'at'], 0, 'Bu yerdan uzoqmi?'],
      ]],
      ['Do‘konda', 'gem', [
        ['How much ___ these shoes?', ['are', 'is', 'do', 'cost'], 0, 'Bu tuflilar qancha turadi?'],
        ['Can I ___ it on?', ['try', 'wear', 'put', 'test'], 0, 'Kiyib ko‘rsam bo‘ladimi?'],
        ['Do you have it in a smaller ___?', ['size', 'number', 'measure', 'big'], 0, 'Kichikroq o‘lchami bormi?'],
        ['I’ve already ___ a souvenir.', ['bought', 'buy', 'buyed', 'buying'], 0, 'Esdalik sovg‘a allaqachon sotib oldim.'],
      ]],
      ['Suhbat mashqi', 'mic', [
        ['Have you ever ___ to London?', ['been', 'gone', 'went', 'go'], 0, 'Londonda hech bo‘lganmisiz?'],
        ['How long are you ___?', ['staying', 'stay', 'stayed', 'stays'], 0, 'Qancha muddat qolasiz?'],
        ['I’m here ___ a week.', ['for', 'since', 'during', 'while'], 0, 'Bu yerda bir haftaga keldim.'],
        ['Could you ___ that, please?', ['repeat', 'again', 'say again of', 'repeating'], 0, 'Takrorlab yubora olasizmi?'],
      ]],
    ],
  },
  {
    title: 'Sog‘liq va sport', description: 'Shifokorda, dorixona, sport va kayfiyat', level: 'B1', grammar: 'future',
    lessons: [
      ['Shifokorda', 'warning', [
        ['I have a terrible ___.', ['headache', 'head pain', 'headpain', 'ache head'], 0, 'Boshim qattiq og‘riyapti.'],
        ['How long have you ___ like this?', ['felt', 'feel', 'feeling', 'feels'], 0, 'Qachondan beri shunday his qilyapsiz?'],
        ['You should ___ more water.', ['drink', 'drinking', 'to drink', 'drank'], 0, 'Ko‘proq suv ichishingiz kerak.'],
        ['I’ll ___ you some medicine.', ['give', 'giving', 'gave', 'given'], 0, 'Sizga dori beraman.'],
      ]],
      ['Dorixona', 'check', [
        ['Do I need a ___ for this?', ['prescription', 'recipe', 'receipt', 'description'], 0, 'Buning uchun retsept kerakmi?'],
        ['Take two tablets ___ day.', ['a', 'in', 'on', 'per a'], 0, 'Kuniga ikki tabletka iching.'],
        ['It will ___ you feel better.', ['help', 'helps', 'helping', 'to help'], 0, 'Bu o‘zingizni yaxshi his qilishingizga yordam beradi.'],
        ['Are there any side ___?', ['effects', 'affects', 'effect', 'results'], 0, 'Nojo‘ya ta’sirlari bormi?'],
      ]],
      ['Sport zali', 'fire', [
        ['I’m going to ___ a gym next month.', ['join', 'enter to', 'go in', 'joining'], 0, 'Keyingi oy sport zaliga yozilaman.'],
        ['She ___ every morning.', ['runs', 'run', 'running', 'is run'], 0, 'U har tong yuguradi.'],
        ['I’ll ___ fit by summer.', ['get', 'make', 'do', 'become to'], 0, 'Yozgacha qomatimni tiklayman.'],
        ['Don’t forget to ___ up first.', ['warm', 'heat', 'hot', 'warming'], 0, 'Avval badanni qizdirishni unutmang.'],
      ]],
      ['Ovqatlanish', 'star', [
        ['I’m trying to eat ___ sugar.', ['less', 'fewer', 'little', 'least'], 0, 'Kamroq shakar yeyishga harakat qilyapman.'],
        ['Vegetables are good ___ you.', ['for', 'to', 'at', 'with'], 0, 'Sabzavotlar foydali.'],
        ['I will ___ fast food.', ['avoid', 'avoiding', 'to avoid', 'avoided'], 0, 'Fast-fuddan qochaman.'],
        ['A balanced ___ is important.', ['diet', 'food', 'eat', 'dish'], 0, 'Muvozanatli ovqatlanish muhim.'],
      ]],
      ['Kayfiyat', 'sparkles', [
        ['I feel ___ today.', ['tired', 'tiring', 'tire', 'tiredly'], 0, 'Bugun charchaganman.'],
        ['Walking helps me ___.', ['relax', 'relaxing', 'relaxed', 'to relaxing'], 0, 'Yurish dam olishimga yordam beradi.'],
        ['I think it ___ be sunny tomorrow.', ['will', 'is', 'going', 'does'], 0, 'Menimcha, ertaga quyoshli bo‘ladi.'],
        ['He seems ___ about the exam.', ['worried', 'worrying', 'worry', 'worries'], 0, 'U imtihon haqida xavotirda ko‘rinadi.'],
      ]],
      ['Suhbat mashqi', 'mic', [
        ['What will you do ___ the weekend?', ['at', 'in', 'during of', 'by'], 0, 'Dam olish kunlari nima qilasiz?'],
        ['I’m ___ to play tennis.', ['going', 'will', 'go', 'gone'], 0, 'Tennis o‘ynamoqchiman.'],
        ['That sounds ___!', ['great', 'greatly', 'greater', 'greatness'], 0, 'Ajoyib eshitiladi!'],
        ['Maybe I ___ join you.', ['will', 'am', 'do', 'going'], 0, 'Balki sizga qo‘shilarman.'],
      ]],
    ],
  },
  {
    title: 'Muammolarni hal qilish', description: 'Shikoyat, qaytarish, kechikish va kelishuv', level: 'B2', grammar: 'conditionals-1',
    lessons: [
      ['Shikoyat', 'warning', [
        ['I’d like to make a ___.', ['complaint', 'complain', 'complaining', 'complained'], 0, 'Shikoyat qilmoqchiman.'],
        ['The room ___ cleaned yesterday.', ['wasn’t', 'didn’t', 'hasn’t', 'not'], 0, 'Xona kecha tozalanmagan.'],
        ['If you don’t fix it, I ___ ask for a refund.', ['will', 'would', 'am', 'did'], 0, 'Tuzatmasangiz, pulimni qaytarishni so‘rayman.'],
        ['I’m not ___ with the service.', ['satisfied', 'satisfying', 'satisfy', 'satisfaction'], 0, 'Xizmatdan qoniqmadim.'],
      ]],
      ['Qaytarish', 'refresh', [
        ['I’d like to ___ this jacket.', ['return', 'turn back', 'give again', 'returning'], 0, 'Bu kurtkani qaytarmoqchiman.'],
        ['Do you have the ___?', ['receipt', 'recipe', 'prescription', 'bill of'], 0, 'Chekingiz bormi?'],
        ['It was ___ when I opened it.', ['damaged', 'damage', 'damaging', 'damages'], 0, 'Ochganimda shikastlangan edi.'],
        ['Can I ___ it for a different size?', ['exchange', 'change of', 'swap to', 'exchanging'], 0, 'Boshqa o‘lchamga almashtirsam bo‘ladimi?'],
      ]],
      ['Kechikish', 'flame', [
        ['Sorry, I’m running ___.', ['late', 'lately', 'later', 'delay'], 0, 'Kechirasiz, kechikyapman.'],
        ['The train was ___ due to snow.', ['cancelled', 'cancel', 'cancelling', 'cancels'], 0, 'Poyezd qor sababli bekor qilindi.'],
        ['If the bus is late, I ___ take a taxi.', ['will', 'would', 'did', 'am'], 0, 'Avtobus kechiksa, taksi olaman.'],
        ['Please let me know ___ advance.', ['in', 'on', 'at', 'by'], 0, 'Iltimos, oldindan xabar bering.'],
      ]],
      ['Yordam so‘rash', 'bulb', [
        ['Could you ___ me a favour?', ['do', 'make', 'give', 'take'], 0, 'Menga bir yaxshilik qila olasizmi?'],
        ['I’ve ___ my wallet.', ['lost', 'lose', 'losed', 'losing'], 0, 'Hamyonimni yo‘qotib qo‘ydim.'],
        ['Who should I ___ to?', ['speak', 'tell', 'say', 'talk with to'], 0, 'Kim bilan gaplashishim kerak?'],
        ['It was ___ by someone at the station.', ['found', 'find', 'founded', 'finding'], 0, 'Uni bekatda kimdir topibdi.'],
      ]],
      ['Kelishuv', 'check', [
        ['Can we ___ a compromise?', ['reach', 'arrive', 'get to a', 'make up'], 0, 'Kelishuvga erisha olamizmi?'],
        ['That ___ fair to me.', ['sounds', 'listens', 'hears', 'says'], 0, 'Bu menga adolatli tuyuladi.'],
        ['If you lower the price, we ___ sign today.', ['will', 'would have', 'did', 'are'], 0, 'Narxni tushirsangiz, bugun imzolaymiz.'],
        ['Let’s ___ it in writing.', ['put', 'make', 'do', 'set on'], 0, 'Buni yozma ravishda rasmiylashtiraylik.'],
      ]],
      ['Suhbat mashqi', 'mic', [
        ['What seems to be the ___?', ['problem', 'mistake', 'trouble of', 'wrong'], 0, 'Muammo nimada?'],
        ['I ___ for the misunderstanding.', ['apologise', 'sorry', 'excuse', 'regret of'], 0, 'Tushunmovchilik uchun uzr so‘rayman.'],
        ['We’ll ___ it as soon as possible.', ['sort out', 'sort', 'sorting', 'sorted'], 0, 'Buni imkon qadar tez hal qilamiz.'],
        ['Thank you for your ___.', ['patience', 'patient', 'patiently', 'patients'], 0, 'Sabringiz uchun rahmat.'],
      ]],
    ],
  },
];

const G = (uses: GrammarBody['uses'], structure: GrammarBody['structure'], quiz: GrammarBody['quiz'], mistake: GrammarBody['mistake']): GrammarBody => ({ uses, structure, quiz, mistake });

const GRAMMAR: { slug: string; title: string; level: string; minutes: number; body: GrammarBody }[] = [
  {
    slug: 'present-simple', title: 'Present Simple', level: 'A2', minutes: 5,
    body: G(
      [
        { title: 'Odatlar', text: 'Muntazam takrorlanadigan ishlar uchun.', example: 'I drink tea every morning.' },
        { title: 'Doimiy faktlar', text: 'Har doim to‘g‘ri bo‘lgan narsalar.', example: 'Water boils at 100°C.' },
        { title: 'Jadval', text: 'Poyezd, dars kabi belgilangan vaqtlar.', example: 'The train leaves at 7.' },
      ],
      [
        { sign: '+', form: 'I/you/we/they + V · he/she/it + V-s', example: 'She works in a bank.' },
        { sign: '−', form: 'do/does + not + V', example: 'He doesn’t eat meat.' },
        { sign: '?', form: 'Do/Does + ega + V?', example: 'Do you speak English?' },
      ],
      { sentence: 'My brother ___ (play) football every Sunday.', options: ['play', 'plays', 'is playing', 'played'], answer: 1 },
      { wrong: 'He go to school.', correct: 'He goes to school.', note: 'He/she/it bilan fe’lga -s qo‘shiladi — o‘zbek tilida bunday qoida yo‘q, shuning uchun tez-tez tushib qoladi.' },
    ),
  },
  {
    slug: 'past-simple', title: 'Past Simple', level: 'A2', minutes: 5,
    body: G(
      [
        { title: 'Tugagan voqea', text: 'O‘tmishda boshlanib tugagan ish.', example: 'I visited Samarkand last year.' },
        { title: 'Ketma-ket voqealar', text: 'Hikoya qilishda.', example: 'She woke up, had breakfast and left.' },
        { title: 'Aniq vaqt bilan', text: 'yesterday, last week, in 2020, ago.', example: 'We met two years ago.' },
      ],
      [
        { sign: '+', form: 'ega + V-ed / 2-shakl', example: 'They watched a film.' },
        { sign: '−', form: 'did not + V', example: 'I didn’t go out.' },
        { sign: '?', form: 'Did + ega + V?', example: 'Did you call her?' },
      ],
      { sentence: 'We ___ (go) to the cinema yesterday.', options: ['go', 'goed', 'went', 'have gone'], answer: 2 },
      { wrong: 'Yesterday I have visited the museum.', correct: 'Yesterday I visited the museum.', note: '«Yesterday» kabi aniq o‘tgan vaqt bilan Present Perfect emas, Past Simple ishlatiladi.' },
    ),
  },
  {
    slug: 'present-perfect', title: 'Present Perfect', level: 'B1', minutes: 6,
    body: G(
      [
        { title: 'Tajriba', text: 'Hayotda biror marta bo‘lgan voqea, vaqti muhim emas.', example: 'I have been to London twice.' },
        { title: 'Hozirgi natija', text: 'O‘tmishdagi ish hozirga ta’sir qiladi.', example: 'I have lost my keys.' },
        { title: 'Hali davom etmoqda', text: 'for / since bilan.', example: 'She has lived here since 2020.' },
      ],
      [
        { sign: '+', form: 'have/has + V3', example: 'She has finished her work.' },
        { sign: '−', form: 'have/has + not + V3', example: 'I haven’t seen it yet.' },
        { sign: '?', form: 'Have/Has + ega + V3?', example: 'Have you ever tried sushi?' },
      ],
      { sentence: 'She ___ (finish) her homework already.', options: ['finished', 'has finished', 'have finished', 'is finishing'], answer: 1 },
      { wrong: 'I have seen him yesterday.', correct: 'I saw him yesterday.', note: 'O‘zbekchada «ko‘rganman» ham, «ko‘rdim» ham bor, lekin aniq vaqt (yesterday) bo‘lsa inglizchada faqat Past Simple.' },
    ),
  },
  {
    slug: 'future', title: 'Future: will va going to', level: 'B1', minutes: 6,
    body: G(
      [
        { title: 'Shu zahoti qaror', text: 'Gapirayotganda qabul qilingan qaror — will.', example: 'I’ll help you with that.' },
        { title: 'Reja', text: 'Oldindan o‘ylangan niyat — going to.', example: 'I’m going to study abroad.' },
        { title: 'Bashorat', text: 'Fikr — will; dalil bor — going to.', example: 'Look at the clouds! It’s going to rain.' },
      ],
      [
        { sign: '+', form: 'will + V · am/is/are going to + V', example: 'We will win. / She is going to call.' },
        { sign: '−', form: 'won’t + V · am not going to + V', example: 'I won’t be late.' },
        { sign: '?', form: 'Will + ega + V? · Are you going to + V?', example: 'Will you come tomorrow?' },
      ],
      { sentence: 'I’ve bought the tickets. We ___ visit Bukhara next week.', options: ['will', 'are going to', 'go', 'would'], answer: 1 },
      { wrong: 'I will to call you.', correct: 'I will call you.', note: '«will» dan keyin «to» qo‘yilmaydi.' },
    ),
  },
  {
    slug: 'conditionals-1', title: 'Conditionals 1', level: 'B1', minutes: 6,
    body: G(
      [
        { title: 'Haqiqiy shart', text: 'Kelajakda bo‘lishi mumkin bo‘lgan holat va natija.', example: 'If it rains, we will stay home.' },
        { title: 'Ogohlantirish', text: 'Natija haqida ogohlantirish.', example: 'If you touch it, you’ll burn yourself.' },
        { title: 'Va’da', text: 'Shartli va’da.', example: 'If you pass, I’ll buy you a gift.' },
      ],
      [
        { sign: '+', form: 'If + Present Simple, will + V', example: 'If I see her, I’ll tell her.' },
        { sign: '−', form: 'If + don’t/doesn’t, won’t', example: 'If you don’t hurry, you’ll miss the bus.' },
        { sign: '?', form: 'What will you do if …?', example: 'What will you do if it snows?' },
      ],
      { sentence: 'If you ___ (study), you will pass.', options: ['will study', 'study', 'studied', 'studying'], answer: 1 },
      { wrong: 'If it will rain, I will stay home.', correct: 'If it rains, I will stay home.', note: '«If» qismida will ishlatilmaydi — o‘zbekchadagi «yog‘sa» ham kelasi zamon emas.' },
    ),
  },
  {
    slug: 'conditionals-2', title: 'Conditionals 2', level: 'B2', minutes: 7,
    body: G(
      [
        { title: 'Xayoliy holat', text: 'Hozir haqiqatga to‘g‘ri kelmaydigan holat.', example: 'If I had a car, I would drive to work.' },
        { title: 'Maslahat', text: 'If I were you…', example: 'If I were you, I would apologise.' },
        { title: 'Orzu', text: 'Bo‘lishi qiyin narsalar.', example: 'If I won the lottery, I would travel.' },
      ],
      [
        { sign: '+', form: 'If + Past Simple, would + V', example: 'If I knew, I would tell you.' },
        { sign: '−', form: 'If + didn’t, wouldn’t', example: 'If he didn’t work, he wouldn’t have money.' },
        { sign: '?', form: 'What would you do if …?', example: 'What would you do if you were rich?' },
      ],
      { sentence: 'If I ___ (be) you, I would take the job.', options: ['am', 'was being', 'were', 'will be'], answer: 2 },
      { wrong: 'If I would have time, I would help.', correct: 'If I had time, I would help.', note: '«If» qismida would emas, o‘tgan zamon shakli ishlatiladi.' },
    ),
  },
  {
    slug: 'passive-voice', title: 'Passive voice', level: 'B2', minutes: 7,
    body: G(
      [
        { title: 'Bajaruvchi muhim emas', text: 'Ish o‘zi muhim bo‘lganda.', example: 'The bridge was built in 1894.' },
        { title: 'Rasmiy uslub', text: 'Ilmiy va rasmiy matnlarda.', example: 'The results are published online.' },
        { title: 'Bajaruvchi noma’lum', text: 'Kim qilgani aniq emas.', example: 'My phone was stolen.' },
      ],
      [
        { sign: '+', form: 'be + V3', example: 'English is spoken here.' },
        { sign: '−', form: 'be + not + V3', example: 'The room wasn’t cleaned.' },
        { sign: '?', form: 'be + ega + V3?', example: 'Was the email sent?' },
      ],
      { sentence: 'This film ___ (make) in 2019.', options: ['made', 'was made', 'is making', 'has make'], answer: 1 },
      { wrong: 'The letter was wrote yesterday.', correct: 'The letter was written yesterday.', note: 'Passivda fe’lning 3-shakli (V3) kerak: write → written.' },
    ),
  },
];

const W = (word: string, ipa: string, pos: string, level: string, uz: string, example: string): ContentWord => ({ word, ipa, pos, level, uz, example });

const CONTENT: { title: string; type: ContentType; level: string; minutes: number; icon: string; featured?: boolean; body: string; words: ContentWord[] }[] = [
  {
    title: 'Heathrow aeroportida birinchi kun', type: ContentType.Video, level: 'B1', minutes: 8, icon: 'plane', featured: true,
    body: 'Welcome to Heathrow, one of the busiest airports in the world. When you land, follow the signs to passport control. Have your passport and boarding pass ready. After that, go to baggage reclaim and find your flight number on the screen. If your bag is missing, go to the lost luggage desk. You can take the train to central London. It is fast and it takes only fifteen minutes. Remember to buy a ticket before you get on the train.',
    words: [W('passport control', '/ˈpɑːs.pɔːt kənˈtrəʊl/', 'ot', 'B1', 'pasport nazorati', 'Follow the signs to passport control.'), W('baggage reclaim', '/ˈbæɡ.ɪdʒ rɪˈkleɪm/', 'ot', 'B1', 'yuk olish joyi', 'Wait for your bag at baggage reclaim.'), W('missing', '/ˈmɪs.ɪŋ/', 'sifat', 'A2', 'yo‘qolgan', 'My bag is missing.'), W('land', '/lænd/', 'fe’l', 'A2', 'qo‘nmoq', 'The plane landed on time.')],
  },
  {
    title: 'Londonda ijara: qo‘llanma', type: ContentType.Article, level: 'B2', minutes: 6, icon: 'key',
    body: 'Finding a flat in London can feel overwhelming. Most landlords ask for a deposit of five weeks’ rent, and you will usually sign a tenancy agreement for at least six months. Before you move in, check the inventory carefully and take photos of anything that is broken. Your deposit must be protected by a government scheme, so ask your landlord for the details. Bills are often not included in the rent, so remember to budget for electricity, water and internet. If something breaks, tell your landlord in writing as soon as possible.',
    words: [W('landlord', '/ˈlænd.lɔːd/', 'ot', 'B1', 'uy egasi (ijaraga beruvchi)', 'My landlord fixed the heating.'), W('overwhelming', '/ˌəʊ.vəˈwel.mɪŋ/', 'sifat', 'B2', 'juda og‘ir, bosib tushadigan', 'The first week was overwhelming.'), W('deposit', '/dɪˈpɒz.ɪt/', 'ot', 'B1', 'garov puli', 'We paid a deposit of £2000.'), W('tenancy', '/ˈten.ən.si/', 'ot', 'B2', 'ijara (muddati)', 'The tenancy lasts twelve months.'), W('inventory', '/ˈɪn.vən.tər.i/', 'ot', 'B2', 'mulk ro‘yxati', 'Check the inventory before you sign.')],
  },
  {
    title: 'Ingliz tilida small talk', type: ContentType.Podcast, level: 'A2', minutes: 12, icon: 'headphones',
    body: 'Small talk is a short and friendly conversation about simple topics. People in Britain often talk about the weather. You can say: lovely day, isn’t it? Or: it’s freezing today! Other safe topics are weekend plans, food and travel. Ask open questions like: what did you do at the weekend? Listen carefully and show interest. Avoid questions about money or age. A smile and a simple question can start a great conversation.',
    words: [W('small talk', '/ˈsmɔːl ˌtɔːk/', 'ot', 'A2', 'yengil suhbat', 'We made small talk while waiting.'), W('freezing', '/ˈfriː.zɪŋ/', 'sifat', 'A2', 'juda sovuq', 'It’s freezing outside!'), W('avoid', '/əˈvɔɪd/', 'fe’l', 'B1', 'qochmoq', 'Avoid personal questions.')],
  },
  {
    title: 'IELTS Speaking: 2-qism sirlari', type: ContentType.Video, level: 'B2', minutes: 15, icon: 'mic',
    body: 'In Part 2 of the IELTS Speaking test you get a card with a topic and one minute to prepare. Use this minute well. Write key words, not full sentences. Try to speak for the full two minutes. Tell a story with a clear beginning, middle and end. Use linking words such as however, moreover and as a result. Do not worry about small mistakes; fluency is more important than perfection. Finish with a short personal opinion.',
    words: [W('fluency', '/ˈfluː.ən.si/', 'ot', 'B2', 'ravonlik', 'Fluency matters more than perfection.'), W('moreover', '/mɔːrˈəʊ.vər/', 'ravish', 'B2', 'bundan tashqari', 'Moreover, it is cheap.'), W('prepare', '/prɪˈpeər/', 'fe’l', 'A2', 'tayyorlanmoq', 'You have one minute to prepare.')],
  },
  {
    title: 'Sherlock Holmes: Qizil boshlilar', type: ContentType.Book, level: 'B2', minutes: 20, icon: 'openbook',
    body: 'I had called upon my friend, Mr. Sherlock Holmes, one day in the autumn of last year and found him in deep conversation with a very stout, florid-faced, elderly gentleman with fiery red hair. With an apology for my intrusion, I was about to withdraw when Holmes pulled me abruptly into the room and closed the door behind me. You could not possibly have come at a better time, my dear Watson, he said cordially.',
    words: [W('stout', '/staʊt/', 'sifat', 'C1', 'to‘lagina, semiz', 'A stout old gentleman entered.'), W('intrusion', '/ɪnˈtruː.ʒən/', 'ot', 'C1', 'bezovta qilish, kirib kelish', 'Sorry for the intrusion.'), W('abruptly', '/əˈbrʌpt.li/', 'ravish', 'B2', 'birdan, keskin', 'He stopped abruptly.'), W('cordially', '/ˈkɔː.di.ə.li/', 'ravish', 'C1', 'samimiy', 'He greeted us cordially.')],
  },
  {
    title: 'Toshkentdan Samarqandga poyezdda', type: ContentType.Article, level: 'B1', minutes: 5, icon: 'rocket',
    body: 'The fastest way to travel from Tashkent to Samarkand is by the high-speed train. The journey takes about two hours. You should book your ticket online a few days in advance, because trains are often full in summer. Arrive at the station thirty minutes early to go through security. On board, you can buy tea and snacks. When you arrive, take a taxi to the Registan, which is only fifteen minutes from the station.',
    words: [W('high-speed', '/ˌhaɪˈspiːd/', 'sifat', 'B1', 'tezyurar', 'We took the high-speed train.'), W('in advance', '/ɪn ədˈvɑːns/', 'ibora', 'B1', 'oldindan', 'Book in advance.'), W('on board', '/ɒn ˈbɔːd/', 'ibora', 'B1', 'bortda, ichida', 'Snacks are sold on board.')],
  },
  {
    title: 'Ish intervyusida 10 ta savol', type: ContentType.Podcast, level: 'B1', minutes: 18, icon: 'brief',
    body: 'Job interviews often use the same questions. Tell me about yourself. Why do you want this job? What are your strengths and weaknesses? Where do you see yourself in five years? Prepare short answers with real examples from your experience. Be honest about your weaknesses and explain how you are improving. At the end, always ask the interviewer a question about the team or the company.',
    words: [W('strength', '/streŋθ/', 'ot', 'B1', 'kuchli tomon', 'Teamwork is my main strength.'), W('weakness', '/ˈwiːk.nəs/', 'ot', 'B1', 'zaif tomon', 'Every candidate has a weakness.'), W('interviewer', '/ˈɪn.tə.vjuː.ər/', 'ot', 'B1', 'suhbat oluvchi', 'The interviewer smiled.')],
  },
  {
    title: 'Kino tili: “The Terminal” sahnalari', type: ContentType.Video, level: 'B1', minutes: 10, icon: 'film',
    body: 'In this lesson we look at useful phrases from airport scenes. The officer says: your passport is not valid at this time. The traveller asks: can you repeat that, please? Later he learns to ask for food and directions. Notice how people use polite forms like could you and would you mind. Watch the scenes again and repeat each line after the actors to practise your pronunciation.',
    words: [W('valid', '/ˈvæl.ɪd/', 'sifat', 'B1', 'amaldagi, yaroqli', 'Your visa is valid for a year.'), W('would you mind', '/wʊd ju ˈmaɪnd/', 'ibora', 'B1', 'malol kelmasa', 'Would you mind opening the window?'), W('practise', '/ˈpræk.tɪs/', 'fe’l', 'A2', 'mashq qilmoq', 'Practise every day.')],
  },
];

const GROUPS = [
  { title: 'Sayohatchilar', icon: 'plane' },
  { title: 'IELTS 7+', icon: 'target' },
  { title: 'Kino klubi', icon: 'film' },
  { title: 'Kitobxonlar', icon: 'openbook' },
  { title: 'IT va AI', icon: 'robot' },
];

let seeded: Promise<void> | null = null;

// Namuna kontent: jadval bo'sh bo'lsa bir marta yuklanadi
export function SeedLearn(): Promise<void> {
  seeded ??= (async () => {
    if (!(await CourseUnit.count())) {
      for (const [i, unit] of UNITS.entries()) {
        const saved = await CourseUnit.save(CourseUnit.create({ position: i + 1, title: unit.title, description: unit.description, level: unit.level, grammarSlug: unit.grammar }));
        await CourseLesson.save(unit.lessons.map(([title, icon, rows], j) => CourseLesson.create({ unitId: saved.id, position: j + 1, title, icon, exercises: ex(rows) })));
      }
    }
    if (!(await GrammarTopic.count())) {
      await GrammarTopic.save(GRAMMAR.map((x, i) => GrammarTopic.create({ ...x, position: i + 1 })));
    }
    if (!(await ContentItem.count())) {
      await ContentItem.save(CONTENT.map((x) => ContentItem.create({ ...x, featured: x.featured ?? false })));
    }
    if (!(await CommunityGroup.count())) {
      await CommunityGroup.save(GROUPS.map((x) => CommunityGroup.create({ title: x.title, icon: x.icon })));
    }
  })().catch((error) => {
    seeded = null;
    throw error;
  });
  return seeded;
}
