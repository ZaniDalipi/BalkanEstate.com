import React from 'react';

/** Landmark buildings, Balkan inspired: one per country, the castle only on wider footers. */
export const LandmarkBuildings: React.FC = () => (
    <div className="absolute bottom-0 left-0 right-0 flex items-end justify-around px-2" style={{ height: '90px' }}>
        {/* Albanian Tower (inspired by Tirana) */}
        <div className="relative building-hover" style={{ height: '55px', width: '30px' }}>
            <div className="absolute bottom-0 w-full h-full bg-gradient-to-b from-red-500 to-red-700 rounded-t-sm shadow-lg">
                <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px]">🇦🇱</div>
                {[...Array(4)].map((_, floor) => (
                    <div key={floor} className="flex justify-around px-1 py-1">
                        {[...Array(2)].map((_, w) => (
                            <div key={w} className="w-2.5 h-2 bg-yellow-200/80 rounded-sm animate-window" style={{ animationDelay: `${Math.random() * 3}s` }} />
                        ))}
                    </div>
                ))}
            </div>
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-4 h-3 bg-red-800 rounded-t-full" />
        </div>

        {/* Serbian Building (inspired by Belgrade) */}
        <div className="relative building-hover" style={{ height: '65px', width: '35px' }}>
            <div className="absolute bottom-0 w-full h-full bg-gradient-to-b from-blue-500 to-blue-700 rounded-t shadow-lg">
                <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px]">🇷🇸</div>
                {[...Array(5)].map((_, floor) => (
                    <div key={floor} className="flex justify-around px-1.5 py-1">
                        {[...Array(2)].map((_, w) => (
                            <div key={w} className="w-3 h-2 bg-yellow-200/80 rounded-sm animate-window" style={{ animationDelay: `${Math.random() * 3}s` }} />
                        ))}
                    </div>
                ))}
            </div>
            <div className="absolute -top-2 left-0 right-0 h-2 bg-white/30 rounded-t" />
        </div>

        {/* Greek Temple Style */}
        <div className="relative building-hover" style={{ height: '45px', width: '45px' }}>
            <div className="absolute bottom-0 w-full h-[35px] bg-gradient-to-b from-sky-100 to-sky-200 shadow-lg">
                <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px]">🇬🇷</div>
                {/* Columns */}
                <div className="flex justify-around h-full pt-4 px-1">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="w-2 h-full bg-gradient-to-b from-white to-sky-300 rounded-t" />
                    ))}
                </div>
            </div>
            {/* Temple roof */}
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[25px] border-r-[25px] border-b-[12px] border-l-transparent border-r-transparent border-b-sky-300" />
        </div>

        {/* Croatian Coastal House */}
        <div className="relative building-hover" style={{ height: '40px', width: '32px' }}>
            <div className="absolute bottom-0 w-full h-full bg-gradient-to-b from-orange-300 to-orange-500 rounded-t shadow-lg">
                <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px]">🇭🇷</div>
                <div className="flex justify-around px-1.5 py-2 pt-4">
                    {[...Array(2)].map((_, w) => (
                        <div key={w} className="w-3 h-4 bg-blue-400/80 rounded-t-full animate-window" style={{ animationDelay: `${Math.random() * 3}s` }} />
                    ))}
                </div>
            </div>
            {/* Red tile roof */}
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[20px] border-r-[20px] border-b-[16px] border-l-transparent border-r-transparent border-b-red-600" />
        </div>

        {/* Bulgarian Church Style */}
        <div className="relative building-hover" style={{ height: '60px', width: '28px' }}>
            <div className="absolute bottom-0 w-full h-[45px] bg-gradient-to-b from-emerald-400 to-emerald-600 rounded-t shadow-lg">
                <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px]">🇧🇬</div>
                {[...Array(3)].map((_, floor) => (
                    <div key={floor} className="flex justify-center px-1 py-1.5 pt-3">
                        <div className="w-3 h-2.5 bg-yellow-200/80 rounded-t-full animate-window" style={{ animationDelay: `${Math.random() * 3}s` }} />
                    </div>
                ))}
            </div>
            {/* Onion dome */}
            <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                <div className="w-4 h-5 bg-gradient-to-b from-amber-400 to-amber-600 rounded-full" />
                <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-1 h-2 bg-amber-300" />
            </div>
        </div>

        {/* Bosnian Ottoman Style */}
        <div className="relative building-hover" style={{ height: '50px', width: '35px' }}>
            <div className="absolute bottom-0 w-full h-[40px] bg-gradient-to-b from-amber-100 to-amber-300 shadow-lg">
                <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px]">🇧🇦</div>
                <div className="flex justify-around px-1 py-2 pt-4">
                    {[...Array(2)].map((_, w) => (
                        <div key={w} className="w-3 h-5 bg-amber-800/60 rounded-t-full animate-window" style={{ animationDelay: `${Math.random() * 3}s` }} />
                    ))}
                </div>
            </div>
            {/* Minaret-inspired top */}
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-3 h-4 bg-gradient-to-b from-teal-400 to-teal-600 rounded-t-full" />
        </div>

        {/* Montenegrin Coastal */}
        <div className="relative building-hover" style={{ height: '35px', width: '30px' }}>
            <div className="absolute bottom-0 w-full h-full bg-gradient-to-b from-stone-300 to-stone-500 rounded-t shadow-lg">
                <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px]">🇲🇪</div>
                <div className="flex justify-around px-1.5 pt-4">
                    {[...Array(2)].map((_, w) => (
                        <div key={w} className="w-2.5 h-3 bg-sky-300/80 rounded-sm animate-window" style={{ animationDelay: `${Math.random() * 3}s` }} />
                    ))}
                </div>
            </div>
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[18px] border-r-[18px] border-b-[12px] border-l-transparent border-r-transparent border-b-orange-700" />
        </div>

        {/* Romanian Castle Style */}
        <div className="relative building-hover hidden @xl:block" style={{ height: '70px', width: '40px' }}>
            <div className="absolute bottom-0 w-full h-[50px] bg-gradient-to-b from-purple-400 to-purple-700 shadow-lg">
                <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px]">🇷🇴</div>
                {[...Array(4)].map((_, floor) => (
                    <div key={floor} className="flex justify-around px-1.5 py-1 pt-3">
                        {[...Array(2)].map((_, w) => (
                            <div key={w} className="w-2.5 h-2 bg-yellow-200/80 rounded-sm animate-window" style={{ animationDelay: `${Math.random() * 3}s` }} />
                        ))}
                    </div>
                ))}
            </div>
            {/* Castle towers */}
            <div className="absolute -top-5 left-0 w-3 h-6 bg-purple-800 rounded-t">
                <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[5px] border-l-transparent border-r-transparent border-b-purple-900" />
            </div>
            <div className="absolute -top-5 right-0 w-3 h-6 bg-purple-800 rounded-t">
                <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[5px] border-l-transparent border-r-transparent border-b-purple-900" />
            </div>
        </div>
    </div>
);
