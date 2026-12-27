import { fireEvent, render, screen } from '@testing-library/react';
import { spyElementPrototypes } from '@rc-component/util';
import type { ReactNode } from 'react';
import React, { StrictMode, useRef, useState } from 'react';
import { act } from 'react-dom/test-utils';
import type { TourProps } from '../src/index';
import Tour from '../src/index';
import { getPlacements, placements } from '../src/placements';
import { getPlacement } from '../src/util';
import { resizeWindow, scrollWindow } from './utils';

const mockBtnRect = (
  rect: {
    x: number;
    y: number;
    width: number;
    height: number;
  },
  scrollIntoViewCb?: () => void,
) => {
  spyElementPrototypes(HTMLButtonElement, {
    getBoundingClientRect: {
      get(): any {
        return () => ({ ...rect, left: rect.x, top: rect.y });
      },
    },
    scrollIntoView: {
      get(): any {
        scrollIntoViewCb?.();
        return val => val;
      },
    },
  });
};

describe('Tour', () => {
  let spy: jest.SpyInstance;

  beforeAll(() => {
    spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterAll(() => {
    spy.mockRestore();
  });

  beforeEach(() => {
    jest.resetModules();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    spy.mockReset();
  });

  it('steps in undefined', async () => {
    const Demo = () => {
      return (
        <div style={{ margin: 20 }}>
          <Tour />
        </div>
      );
    };
    render(<Demo />);
  });

  it('single', async () => {
    const Demo = () => {
      const btnRef = useRef<HTMLButtonElement>(null);
      return (
        <div style={{ margin: 20 }}>
          <button ref={btnRef}>按钮</button>
          <Tour
            placement={'bottom'}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => btnRef.current,
              },
            ]}
          />
        </div>
      );
    };
    const { getByText, baseElement } = render(<Demo />);
    expect(getByText('创建一条数据')).toBeTruthy();
    expect(document.querySelector('.rc-tour-placeholder-animated')).toBeFalsy();
    expect(baseElement).toMatchSnapshot();
  });

  describe('renderPanel', () => {
    it('basic', async () => {
      const Demo = () => {
        const btnRef = useRef<HTMLButtonElement>(null);
        return (
          <div style={{ margin: 20 }}>
            <button ref={btnRef}>按钮</button>
            <Tour
              placement={'bottom'}
              steps={[
                {
                  title: '创建',
                  description: '创建一条数据',
                  target: () => btnRef.current,
                },
              ]}
              renderPanel={(props, current) => (
                <div>
                  {props.title},当前在第{current}步,描述为{props.description}
                </div>
              )}
            />
          </div>
        );
      };
      const { getByText, baseElement } = render(<Demo />);
      expect(getByText('创建,当前在第0步,描述为创建一条数据')).toBeTruthy();
      expect(baseElement).toMatchSnapshot();
    });

    it('closable.closeIcon should be empty', () => {
      const renderPanel = jest.fn(() => null);

      render(
        <Tour
          open
          steps={[
            {
              title: 'bamboo',
              description: 'little',
            },
          ]}
          renderPanel={renderPanel}
        />,
      );

      expect(renderPanel).toHaveBeenCalledWith(
        expect.objectContaining({
          closable: expect.objectContaining({
            closeIcon: undefined,
          }),
        }),
        0,
      );
    });
  });

  it('basic', () => {
    const Demo = () => {
      const createBtnRef = useRef<HTMLButtonElement>(null);
      const updateBtnRef = useRef<HTMLButtonElement>(null);
      const deleteBtnRef = useRef<HTMLButtonElement>(null);
      return (
        <div style={{ margin: 20 }}>
          <div>
            <button ref={createBtnRef}>Create</button>
            <div style={{ height: 200 }} />
            <button ref={updateBtnRef}>Update</button>
            <button ref={deleteBtnRef}>Delete</button>
          </div>
          <div style={{ height: 200 }} />

          <Tour
            defaultCurrent={1}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => createBtnRef.current,
                mask: true,
              },
              {
                title: '更新',
                description: (
                  <div>
                    <span>更新一条数据</span>
                    <button>帮助文档</button>
                  </div>
                ),
                target: () => updateBtnRef.current,
              },
              {
                title: '删除',
                description: (
                  <div>
                    <span>危险操作:删除一条数据</span>
                    <button>帮助文档</button>
                  </div>
                ),
                target: () => deleteBtnRef.current,
                mask: true,
                style: { color: 'red' },
              },
            ]}
          />
        </div>
      );
    };
    const { getByText, baseElement } = render(<Demo />);
    expect(getByText('更新一条数据')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Prev' }));
    expect(getByText('创建一条数据')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(getByText('更新一条数据')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(getByText('危险操作:删除一条数据')).toBeTruthy();
    expect(document.querySelector('.rc-tour')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(document.querySelector('.rc-tour')).toBeFalsy();
    expect(baseElement).toMatchSnapshot();
  });

  describe('animated', () => {
    const Demo = ({ animated }) => {
      const btnRef = useRef<HTMLButtonElement>(null);
      return (
        <div style={{ margin: 20 }}>
          <button ref={btnRef}>按钮</button>
          <Tour
            placement={'bottom'}
            rootClassName={'customClassName'}
            animated={animated}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => btnRef.current,
              },
            ]}
          />
        </div>
      );
    };
    it('false', () => {
      render(<Demo animated={false} />);
      expect(
        document.querySelector('.rc-tour-placeholder-animated'),
      ).toBeFalsy();
    });
    it('true', () => {
      const { baseElement } = render(<Demo animated={true} />);
      expect(
        document.querySelector('.rc-tour-placeholder-animated'),
      ).toBeTruthy();
      expect(baseElement).toMatchSnapshot();
    });
    it('placeholder true', () => {
      const { baseElement } = render(<Demo animated={{ placeholder: true }} />);
      expect(
        document.querySelector('.rc-tour-placeholder-animated'),
      ).toBeTruthy();
      expect(baseElement).toMatchSnapshot();
    });
  });

  it('rootClassName', async () => {
    const Demo = () => {
      const btnRef = useRef<HTMLButtonElement>(null);
      return (
        <div style={{ margin: 20 }}>
          <button ref={btnRef}>按钮</button>
          <Tour
            placement={'bottom'}
            rootClassName={'customClassName'}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => btnRef.current,
              },
            ]}
          />
        </div>
      );
    };
    const { baseElement } = render(<Demo />);

    expect(document.querySelector('.rc-tour.customClassName')).toBeTruthy();
    expect(
      document.querySelector('.rc-tour-mask.customClassName'),
    ).toBeTruthy();
    expect(
      document.querySelector('.rc-tour-target-placeholder.customClassName'),
    ).toBeTruthy();
    expect(baseElement).toMatchSnapshot();
  });

  it('open', () => {
    const Demo = () => {
      const [open, setOpen] = useState(false);
      return (
        <div style={{ margin: 20 }}>
          <button
            onClick={() => {
              setOpen(!open);
            }}
          >
            open
          </button>

          <Tour
            placement={'bottom'}
            open={open}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: undefined,
              },
            ]}
          />
        </div>
      );
    };

    const { getByText } = render(<Demo />);
    expect(document.querySelector(`.rc-tour`)).toBeFalsy();
    fireEvent.click(screen.getByRole('button', { name: 'open' }));
    expect(document.querySelector(`.rc-tour`)).toBeTruthy();
    expect(getByText('创建一条数据')).toBeTruthy();
  });

  describe('showArrow', () => {
    it('should show tooltip arrow default', () => {
      let arrow = true;
      const Demo = () => {
        const btnRef = useRef<HTMLButtonElement>(null);
        return (
          <div style={{ margin: 20 }}>
            <button ref={btnRef}>按钮</button>
            <Tour
              placement={'bottom'}
              arrow={arrow}
              steps={[
                {
                  title: '创建',
                  description: '创建一条数据',
                  target: () => btnRef.current,
                },
              ]}
            />
          </div>
        );
      };

      const { rerender, baseElement } = render(<Demo />);
      expect(document.querySelector(`.rc-tour-arrow`)).toBeTruthy();

      arrow = false;
      rerender(<Demo />);
      expect(document.querySelector(`.rc-tour-arrow`)).toBeFalsy();
      expect(baseElement).toMatchSnapshot();
    });
  });

  it('onClose', () => {
    const onClose = jest.fn();
    render(
      <Tour
        onClose={onClose}
        steps={[
          {
            title: '创建',
            description: '创建一条数据',
          },
        ]}
      />,
    );

    fireEvent.click(document.querySelector('.rc-tour-close-x'));
    expect(onClose).toHaveBeenCalled();
  });

  it('should return step 1 when reopen', () => {
    const Demo = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button className="open-tour" onClick={() => setOpen(true)}>
            open
          </button>
          <Tour
            open={open}
            onClose={() => setOpen(false)}
            steps={[
              {
                title: 'step 1',
                description: '创建一条数据',
              },
              {
                title: 'step 2',
                description: '创建一条数据',
              },
            ]}
          />
        </>
      );
    };

    const { baseElement } = render(<Demo />);

    fireEvent.click(document.querySelector('.open-tour'));
    fireEvent.click(document.querySelector('.rc-tour-next-btn'));
    expect(document.querySelector('.rc-tour-title').innerHTML).toBe('step 2');
    fireEvent.click(document.querySelector('.rc-tour-close-x'));
    fireEvent.click(document.querySelector('.open-tour'));
    expect(document.querySelector('.rc-tour-title').innerHTML).toBe('step 1');
    expect(baseElement).toMatchSnapshot();
  });

  it('should keep current when controlled', () => {
    const Demo = () => {
      const [open, setOpen] = useState(false);
      const [current, setCurrent] = useState(0);
      return (
        <>
          <button className="open-tour" onClick={() => setOpen(true)}>
            open
          </button>
          <Tour
            current={current}
            onChange={setCurrent}
            open={open}
            onClose={() => setOpen(false)}
            steps={[
              {
                title: 'step 1',
                description: '创建一条数据',
              },
              {
                title: 'step 2',
                description: '创建一条数据',
              },
            ]}
          />
        </>
      );
    };

    const { baseElement } = render(<Demo />);

    fireEvent.click(document.querySelector('.open-tour'));
    fireEvent.click(document.querySelector('.rc-tour-next-btn'));
    expect(document.querySelector('.rc-tour-title').innerHTML).toBe('step 2');
    fireEvent.click(document.querySelector('.rc-tour-close-x'));
    fireEvent.click(document.querySelector('.open-tour'));
    expect(document.querySelector('.rc-tour-title').innerHTML).toBe('step 2');
    expect(baseElement).toMatchSnapshot();
  });

  it('should update position when window resize', async () => {
    mockBtnRect({
      x: 800,
      y: 333,
      width: 230,
      height: 180,
    });
    const Demo = () => {
      const btnRef = useRef<HTMLButtonElement>(null);

      return (
        <div style={{ width: '100%' }}>
          <button
            className="btn2"
            ref={btnRef}
            onClick={() => {
              mockBtnRect({
                x: 15,
                y: 10,
                width: 230,
                height: 180,
              });
              resizeWindow(300, 200);
            }}
          >
            按钮
          </button>
          <Tour
            open
            placement={'bottom'}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => btnRef.current,
              },
            ]}
          />
        </div>
      );
    };
    const { baseElement, unmount } = render(<Demo />);
    expect(
      baseElement.querySelector('.rc-tour-target-placeholder'),
    ).toHaveStyle('left: 794px; top: 327px; width: 242px; height: 192px;');
    fireEvent.click(baseElement.querySelector('.btn2'));
    await act(() => {
      jest.runAllTimers();
    });
    expect(
      baseElement.querySelector('.rc-tour-target-placeholder'),
    ).toHaveStyle('left: 9px; top: 4px; width: 242px; height: 192px;');

    expect(baseElement).toMatchSnapshot();

    unmount();
    mockBtnRect({
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    });
  });

  it("should support customStyle to change mask's style", () => {
    const Demo = () => {
      const btn1Ref = useRef<HTMLButtonElement>(null);
      const btn2Ref = useRef<HTMLButtonElement>(null);

      return (
        <div style={{ width: '100%' }}>
          <button className="btn1" ref={btn1Ref}>
            按钮1
          </button>
          <button className="btn2" ref={btn2Ref}>
            按钮2
          </button>
          <Tour
            open
            placement={'bottom'}
            mask={{
              style: {
                boxShadow: 'inset 0 0 80px #333',
              },
              color: 'rgba(255,0,0,0.5)',
            }}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => btn1Ref.current,
              },
              {
                title: '创建2',
                description: '创建一条数据2',
                target: () => btn2Ref.current,
                mask: {
                  style: {
                    boxShadow: 'inset 0 0 30px green',
                  },
                  color: 'rgba(80,0,0,0.5)',
                },
              },
            ]}
          />
        </div>
      );
    };
    const { baseElement } = render(<Demo />);

    expect(baseElement.querySelector('.rc-tour-mask')).toHaveStyle(
      'box-shadow: inset 0 0 80px #333',
    );
    expect(baseElement.querySelectorAll('rect')[2]).toHaveAttribute(
      'fill',
      'rgba(255,0,0,0.5)',
    );
    fireEvent.click(document.querySelector('.rc-tour-next-btn'));
    expect(baseElement.querySelector('.rc-tour-mask')).toHaveStyle(
      'box-shadow: inset 0 0 30px green',
    );
    expect(baseElement.querySelectorAll('rect')[2]).toHaveAttribute(
      'fill',
      'rgba(80,0,0,0.5)',
    );
  });
  it('run in strict mode', () => {
    const App = () => {
      const [open, setOpen] = React.useState(false);
      const btn1 = useRef<HTMLButtonElement>(null);

      return (
        <StrictMode>
          <div style={{ margin: 20 }}>
            <button
              className="btn1"
              onClick={() => {
                setOpen(!open);
              }}
            >
              Open: {String(open)}
            </button>
            <button className="btn2" ref={btn1}>
              Upload
            </button>

            <Tour
              placement={'bottom'}
              open={open}
              onFinish={() => setOpen(false)}
              steps={[
                {
                  title: '创建',
                  description: '创建一条数据',
                  target: undefined,
                },
                {
                  title: '更新',
                  description: '更新一条数据',
                  target: () => btn1.current,
                },
              ]}
            />
          </div>
        </StrictMode>
      );
    };
    // JSDOM lacks pseudo-element styles used by scrollbar measurement.
    const getStyle = window.getComputedStyle.bind(window);
    const styleSpy = jest.spyOn(window, 'getComputedStyle').mockImplementation(element => getStyle(element));
    try {
      const { baseElement } = render(<App />);
      fireEvent.click(baseElement.querySelector('.btn1'));
      expect(baseElement).toMatchSnapshot();
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(baseElement).toMatchSnapshot();
      fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
      expect(spy).not.toHaveBeenCalled();
    } finally {
      styleSpy.mockRestore();
    }
  });

  it('use custom builtinPlacements', async () => {
    const basePlacement = placements;
    basePlacement.bottom.offset = [0, 23];
    const Demo = () => {
      const [open, setOpen] = React.useState(false);
      const btnRef = useRef<HTMLButtonElement>(null);
      return (
        <div style={{ margin: 20 }}>
          <button
            className="btn1"
            ref={btnRef}
            onClick={() => {
              setOpen(true);
            }}
          >
            按钮
          </button>
          <Tour
            animated={false}
            open={open}
            placement={'bottom'}
            arrow={{ pointAtCenter: true }}
            builtinPlacements={basePlacement}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => btnRef.current,
              },
            ]}
          />
        </div>
      );
    };
    const Demo2 = () => {
      const [open, setOpen] = React.useState(false);
      const btnRef = useRef<HTMLButtonElement>(null);
      return (
        <div style={{ margin: 20 }}>
          <button
            className="btn1"
            ref={btnRef}
            onClick={() => {
              setOpen(true);
            }}
          >
            按钮
          </button>
          <Tour
            animated={false}
            open={open}
            placement={'bottom'}
            builtinPlacements={basePlacement}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => btnRef.current,
              },
            ]}
          />
        </div>
      );
    };
    const Demo3 = () => {
      const [open, setOpen] = React.useState(false);
      const btnRef = useRef<HTMLButtonElement>(null);
      return (
        <div style={{ margin: 20 }}>
          <button
            className="btn1"
            ref={btnRef}
            onClick={() => {
              setOpen(true);
            }}
          >
            按钮
          </button>
          <Tour
            animated={false}
            open={open}
            placement={'bottom'}
            builtinPlacements={config =>
              getPlacements(config.arrowPointAtCenter)
            }
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => btnRef.current,
              },
            ]}
          />
        </div>
      );
    };
    const { baseElement } = render(<Demo />);
    fireEvent.click(baseElement.querySelector('.btn1'));
    expect(baseElement).toMatchSnapshot();
    const { baseElement: baseElement2 } = render(<Demo2 />);
    fireEvent.click(baseElement2.querySelector('.btn1'));
    expect(baseElement2).toMatchSnapshot();
    const { baseElement: baseElement3 } = render(<Demo3 />);
    fireEvent.click(baseElement3.querySelector('.btn1'));
    expect(baseElement3).toMatchSnapshot();
  });

  it('should not trigger scrollIntoView when tour is not open', async () => {
    const scrollIntoView = jest.fn();
    mockBtnRect(
      {
        x: 800,
        y: 333,
        width: 230,
        height: 180,
      },
      scrollIntoView,
    );
    const Demo = () => {
      const btnRef = useRef<HTMLButtonElement>(null);
      const [open, setOpen] = useState(false);
      return (
        <div style={{ width: '100%', height: 10, overflow: 'auto' }}>
          <button
            className="btn"
            ref={btnRef}
            onClick={() => {
              setOpen(true);
            }}
          >
            按钮
          </button>
          <Tour
            open={open}
            placement={'bottom'}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => btnRef.current,
              },
            ]}
          />
        </div>
      );
    };
    const { baseElement, unmount } = render(<Demo />);
    expect(scrollIntoView).not.toHaveBeenCalled();
    fireEvent.click(baseElement.querySelector('.btn'));
    await act(() => {
      jest.runAllTimers();
    });
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    unmount();
    mockBtnRect({
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    });
  });
  it('support zIndex', () => {
    const App = ({ zIndex }: { zIndex?: number }) => (
      <Tour
        zIndex={zIndex}
        open
        steps={[
          {
            title: '创建',
            description: '创建一条数据',
          },
        ]}
      />
    );
    const { baseElement, rerender } = render(<App />);
    expect(baseElement.querySelector('.rc-tour-mask')).toHaveStyle({
      zIndex: 1001,
    });
    rerender(<App zIndex={900} />);
    expect(baseElement.querySelector('.rc-tour-mask')).toHaveStyle({
      zIndex: 900,
    });
  });

  it('placement should be center when target null', () => {
    const targetElement = null;
    const placement = undefined;
    const stepPlacement = undefined;

    expect(getPlacement(targetElement, placement, stepPlacement)).toBe(
      'center',
    );
  });
  it('support closeIcon', () => {
    const Demo = ({ closeIcon = false }: { closeIcon?: ReactNode }) => {
      const createBtnRef = useRef<HTMLButtonElement>(null);
      const updateBtnRef = useRef<HTMLButtonElement>(null);
      const deleteBtnRef = useRef<HTMLButtonElement>(null);
      return (
        <div style={{ margin: 20 }}>
          <div>
            <button ref={createBtnRef}>Create</button>
            <div style={{ height: 200 }} />
            <button ref={updateBtnRef}>Update</button>
            <button ref={deleteBtnRef}>Delete</button>
          </div>
          <div style={{ height: 200 }} />

          <Tour
            closeIcon={closeIcon}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => createBtnRef.current,
                mask: true,
              },
              {
                title: '更新',
                closeIcon: !closeIcon,
                description: (
                  <div>
                    <span>更新一条数据</span>
                    <button>帮助文档</button>
                  </div>
                ),
                target: () => updateBtnRef.current,
              },
              {
                title: '删除',
                closeIcon: <span className="custom-del-close-icon">Close</span>,
                description: (
                  <div>
                    <span>危险操作:删除一条数据</span>
                    <button>帮助文档</button>
                  </div>
                ),
                target: () => deleteBtnRef.current,
              },
            ]}
          />
        </div>
      );
    };

    const resetIndex = () => {
      // reset
      fireEvent.click(screen.getByRole('button', { name: 'Prev' }));
      fireEvent.click(screen.getByRole('button', { name: 'Prev' }));
    };

    const { baseElement, rerender } = render(<Demo />);
    expect(baseElement.querySelector('.rc-tour-close')).toBeFalsy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(baseElement.querySelector('.rc-tour-close')).toBeTruthy();
    expect(baseElement.querySelector('.rc-tour-close-x')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(baseElement.querySelector('.rc-tour-close')).toBeTruthy();
    expect(baseElement.querySelector('.rc-tour-close-x')).toBeFalsy();
    expect(baseElement.querySelector('.custom-del-close-icon')).toBeTruthy();

    resetIndex();

    rerender(<Demo closeIcon />);
    expect(baseElement.querySelector('.rc-tour-close')).toBeTruthy();
    expect(baseElement.querySelector('.rc-tour-close-x')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(baseElement.querySelector('.rc-tour-close')).toBeFalsy();
    expect(baseElement.querySelector('.rc-tour-close-x')).toBeFalsy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(baseElement.querySelector('.rc-tour-close')).toBeTruthy();
    expect(baseElement.querySelector('.rc-tour-close-x')).toBeFalsy();
    expect(baseElement.querySelector('.custom-del-close-icon')).toBeTruthy();

    resetIndex();

    rerender(
      <Demo closeIcon={<span className="custom-global-close-icon">X</span>} />,
    );
    expect(baseElement.querySelector('.rc-tour-close')).toBeTruthy();
    expect(baseElement.querySelector('.custom-global-close-icon')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(baseElement.querySelector('.rc-tour-close')).toBeFalsy();
    expect(baseElement.querySelector('.rc-tour-close-x')).toBeFalsy();
    expect(baseElement.querySelector('.custom-global-close-icon')).toBeFalsy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(baseElement.querySelector('.rc-tour-close')).toBeTruthy();
    expect(baseElement.querySelector('.rc-tour-close-x')).toBeFalsy();
    expect(baseElement.querySelector('.custom-del-close-icon')).toBeTruthy();

    resetIndex();
  });

  it('support closable', () => {
    const Demo = ({
      closable = false,
    }: {
      closable?: TourProps['closable'];
    }) => {
      const createBtnRef = useRef<HTMLButtonElement>(null);
      const updateBtnRef = useRef<HTMLButtonElement>(null);
      const deleteBtnRef = useRef<HTMLButtonElement>(null);
      return (
        <div style={{ margin: 20 }}>
          <div>
            <button ref={createBtnRef}>Create</button>
            <div style={{ height: 200 }} />
            <button ref={updateBtnRef}>Update</button>
            <button ref={deleteBtnRef}>Delete</button>
          </div>
          <div style={{ height: 200 }} />

          <Tour
            closable={closable}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => createBtnRef.current,
                mask: true,
              },
              {
                title: '更新',
                closable: !closable,
                description: (
                  <div>
                    <span>更新一条数据</span>
                    <button>帮助文档</button>
                  </div>
                ),
                target: () => updateBtnRef.current,
              },
              {
                title: '删除',
                closable: {
                  closeIcon: (
                    <span className="custom-del-close-icon">Close</span>
                  ),
                  'aria-label': '关闭',
                },
                description: (
                  <div>
                    <span>危险操作:删除一条数据</span>
                    <button>帮助文档</button>
                  </div>
                ),
                target: () => deleteBtnRef.current,
              },
            ]}
          />
        </div>
      );
    };

    const resetIndex = () => {
      // reset
      fireEvent.click(screen.getByRole('button', { name: 'Prev' }));
      fireEvent.click(screen.getByRole('button', { name: 'Prev' }));
    };

    const { baseElement, rerender } = render(<Demo />);
    expect(baseElement.querySelector('.rc-tour-close')).toBeFalsy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(baseElement.querySelector('.rc-tour-close')).toBeTruthy();
    expect(baseElement.querySelector('.rc-tour-close-x')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(baseElement.querySelector('.rc-tour-close')).toBeTruthy();
    expect(baseElement.querySelector('.rc-tour-close-x')).toBeFalsy();
    expect(baseElement.querySelector('.custom-del-close-icon')).toBeTruthy();
    expect(
      baseElement.querySelector('.rc-tour-close').getAttribute('aria-label'),
    ).toBe('关闭');

    resetIndex();

    rerender(<Demo closable />);
    expect(baseElement.querySelector('.rc-tour-close')).toBeTruthy();
    expect(baseElement.querySelector('.rc-tour-close-x')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(baseElement.querySelector('.rc-tour-close')).toBeFalsy();
    expect(baseElement.querySelector('.rc-tour-close-x')).toBeFalsy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(baseElement.querySelector('.rc-tour-close')).toBeTruthy();
    expect(baseElement.querySelector('.rc-tour-close-x')).toBeFalsy();
    expect(baseElement.querySelector('.custom-del-close-icon')).toBeTruthy();
    expect(
      baseElement.querySelector('.rc-tour-close').getAttribute('aria-label'),
    ).toBe('关闭');

    resetIndex();

    rerender(
      <Demo
        closable={{
          closeIcon: <span className="custom-global-close-icon">X</span>,
          'aria-label': '关闭',
        }}
      />,
    );
    expect(baseElement.querySelector('.rc-tour-close')).toBeTruthy();
    expect(baseElement.querySelector('.custom-global-close-icon')).toBeTruthy();
    expect(
      baseElement.querySelector('.rc-tour-close').getAttribute('aria-label'),
    ).toBe('关闭');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(baseElement.querySelector('.rc-tour-close')).toBeFalsy();
    expect(baseElement.querySelector('.rc-tour-close-x')).toBeFalsy();
    expect(baseElement.querySelector('.custom-global-close-icon')).toBeFalsy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(baseElement.querySelector('.rc-tour-close')).toBeTruthy();
    expect(baseElement.querySelector('.rc-tour-close-x')).toBeFalsy();
    expect(baseElement.querySelector('.rc-tour-close')).toBeTruthy();

    resetIndex();
  });

  describe('closable attributes', () => {
    it.each(['root', 'step'])(
      'forwards %s attributes to the close button',
      source => {
        const onClose = jest.fn();
        const onClick = jest.fn();
        const closable = {
          'data-testid': 'tour-close',
          'data-count': 0,
          'aria-label': 'Dismiss tour',
          role: 'button',
          closeIcon: <span>Dismiss</span>,
          title: 'Not a close button attribute',
          onClick,
        };
        const { getByTestId } = render(
          <Tour
            open
            onClose={onClose}
            closable={source === 'root' ? closable : false}
            steps={[
              {
                title: 'Step',
                closable: source === 'step' ? closable : undefined,
              },
            ]}
          />,
        );

        const button = getByTestId('tour-close');
        expect(button).toBe(document.querySelector('button.rc-tour-close'));
        expect(button).toHaveAttribute('data-count', '0');
        expect(button).toHaveAttribute('aria-label', 'Dismiss tour');
        expect(button).toHaveAttribute('role', 'button');
        expect(button).toHaveTextContent('Dismiss');
        expect(button).not.toHaveAttribute('title');
        expect(button).not.toHaveAttribute('closeIcon');

        fireEvent.click(button);
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(onClose).toHaveBeenCalledWith(0);
        expect(onClick).not.toHaveBeenCalled();
      },
    );

    it('replaces root attributes when a step provides closable', () => {
      const { getByTestId, queryByTestId } = render(
        <Tour
          open
          closable={{
            'data-testid': 'root-close',
            'data-root': 'root',
            'aria-label': 'Root',
          }}
          steps={[
            { title: 'Inherit' },
            { title: 'Override', closable: { 'data-testid': 'step-close' } },
            { title: 'Reset', closable: true },
            { title: 'Hide', closable: false },
          ]}
        />,
      );

      expect(getByTestId('root-close')).toHaveAttribute('aria-label', 'Root');
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(queryByTestId('root-close')).toBeNull();
      expect(getByTestId('step-close')).toHaveAttribute('aria-label', 'Close');
      expect(getByTestId('step-close')).not.toHaveAttribute('data-root');

      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      const button = document.querySelector('button.rc-tour-close');
      expect(button).toHaveAttribute('aria-label', 'Close');
      expect(button).not.toHaveAttribute('data-testid');
      expect(button).not.toHaveAttribute('data-root');

      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      expect(document.querySelector('.rc-tour-close')).toBeNull();
    });
  });

  it('Should gap support horizontal offset', async () => {
    const scrollIntoView = jest.fn();
    mockBtnRect(
      {
        x: 800,
        y: 333,
        width: 230,
        height: 180,
      },
      scrollIntoView,
    );
    const Demo = () => {
      const btnRef = useRef<HTMLButtonElement>(null);
      return (
        <div style={{ margin: 20 }}>
          <button ref={btnRef}>按钮</button>
          <Tour
            placement={'bottom'}
            gap={{
              offset: [20, 80],
            }}
            open={true}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => btnRef.current,
              },
            ]}
          />
        </div>
      );
    };
    render(<Demo />);
    await act(() => {
      jest.runAllTimers();
    });
    const targetRect = document
      .getElementById('rc-tour-mask-test-id')
      .querySelectorAll('rect')[1];
    expect(targetRect).toBeTruthy();
    expect(targetRect).toHaveAttribute('width', '270');
    expect(targetRect).toHaveAttribute('height', '340');
  });

  it('render rx with 0 instead of 2 when gap.radius is 0', () => {
    const Demo = ({ radius }) => {
      const btnRef = useRef<HTMLButtonElement>(null);
      return (
        <div style={{ margin: 20 }}>
          <button ref={btnRef}>按钮</button>
          <Tour
            placement={'bottom'}
            gap={{
              radius,
            }}
            open={true}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => btnRef.current,
              },
            ]}
          />
        </div>
      );
    };
    render(<Demo radius={0} />);
    const targetRect = document
      .getElementById('rc-tour-mask-test-id')
      .querySelectorAll('rect')[1];
    expect(targetRect).toBeTruthy();
    expect(targetRect).toHaveAttribute('rx', '0');
  });

  it('support custom styles', () => {
    const customClassnames = {
      mask: 'custom-mask',
      actions: 'custom-actions',
      title: 'custom-title',
      header: 'custom-header',
      section: 'custom-section',
      footer: 'custom-footer',
      description: 'custom-description',
      close: 'custom-close',
    };
    const customStyles = {
      mask: { color: 'white' },
      actions: { color: 'blue' },
      title: { fontSize: '20px' },
      header: { backgroundColor: 'gray' },
      section: { padding: '10px' },
      footer: { borderTop: '1px solid black' },
      description: { fontStyle: 'italic' },
      close: { color: 'red' },
    };
    const Demo = () => {
      const btnRef = useRef<HTMLButtonElement>(null);
      return (
        <div style={{ margin: 20 }}>
          <button ref={btnRef}>按钮</button>
          <Tour
            classNames={customClassnames}
            styles={customStyles}
            open
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => btnRef.current,
              },
            ]}
          />
        </div>
      );
    };
    render(<Demo />);

    const maskElement = document.querySelector('.rc-tour-mask') as HTMLElement;
    const actionsElement = document.querySelector(
      '.rc-tour-actions',
    ) as HTMLElement;
    const titleElement = document.querySelector(
      '.rc-tour-title',
    ) as HTMLElement;
    const headerElement = document.querySelector(
      '.rc-tour-header',
    ) as HTMLElement;
    const sectionElement = document.querySelector(
      '.rc-tour-section',
    ) as HTMLElement;
    const footerElement = document.querySelector(
      '.rc-tour-footer',
    ) as HTMLElement;
    const descriptionElement = document.querySelector(
      '.rc-tour-description',
    ) as HTMLElement;
    const closeElement = document.querySelector(
      '.rc-tour-close',
    ) as HTMLElement;

    // check classNames
    expect(maskElement.classList).toContain('custom-mask');
    expect(actionsElement.classList).toContain('custom-actions');
    expect(titleElement.classList).toContain('custom-title');
    expect(headerElement.classList).toContain('custom-header');
    expect(sectionElement.classList).toContain('custom-section');
    expect(footerElement.classList).toContain('custom-footer');
    expect(descriptionElement.classList).toContain('custom-description');
    expect(closeElement.classList).toContain('custom-close');

    // check styles
    expect(maskElement.style.color).toBe('white');
    expect(actionsElement.style.color).toBe('blue');
    expect(titleElement.style.fontSize).toBe('20px');
    expect(headerElement.style.backgroundColor).toBe('gray');
    expect(sectionElement.style.padding).toBe('10px');
    expect(footerElement.style.borderTop).toBe('1px solid black');
    expect(descriptionElement.style.fontStyle).toBe('italic');
    expect(closeElement.style.color).toBe('red');
  });

  it('inline', async () => {
    const Demo = () => {
      const btnRef = useRef<HTMLButtonElement>(null);
      return (
        <div className="bamboo">
          <button ref={btnRef}>按钮</button>
          <Tour
            open
            getPopupContainer={false}
            steps={[
              {
                title: '创建',
                description: <div className="little" />,
                target: () => btnRef.current,
              },
            ]}
          />
        </div>
      );
    };
    render(<Demo />);
    const container = document.querySelector('.bamboo');
    const children = container.querySelector('.little');

    // Check container has children
    expect(children).toBeTruthy();
  });

  it('should update position when window scroll', async () => {
    mockBtnRect({
      x: 80,
      y: 333,
      width: 230,
      height: 180,
    });
    const Demo = () => {
      const btnRef = useRef<HTMLButtonElement>(null);

      return (
        <div style={{ width: '100%' }}>
          <button
            className="btn2"
            ref={btnRef}
            onClick={() => {
              mockBtnRect({
                x: 80,
                y: 800,
                width: 230,
                height: 180,
              });
              scrollWindow(0, 800);
            }}
          >
            按钮
          </button>
          <Tour
            open
            placement={'bottom'}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
                target: () => btnRef.current,
              },
            ]}
          />
        </div>
      );
    };
    const { baseElement, unmount } = render(<Demo />);
    expect(
      baseElement.querySelector('.rc-tour-target-placeholder'),
    ).toHaveStyle('left: 74px; top: 327px; width: 242px; height: 192px;');
    fireEvent.click(baseElement.querySelector('.btn2'));
    await act(() => {
      jest.runAllTimers();
    });
    expect(
      baseElement.querySelector('.rc-tour-target-placeholder'),
    ).toHaveStyle('left: 74px; top: 794px; width: 242px; height: 192px;');

    expect(baseElement).toMatchSnapshot();

    unmount();
    mockBtnRect({
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    });
  });

  describe('keyboard ESC to close', () => {
    it('should close tour when press ESC', () => {
      const onClose = jest.fn();
      const Demo = () => {
        const [open, setOpen] = useState(true);
        return (
          <Tour
            open={open}
            onClose={(current) => {
              setOpen(false);
              onClose(current);
            }}
            steps={[
              {
                title: '创建',
                description: '创建一条数据',
              },
            ]}
          />
        );
      };
      
      render(<Demo />);

      expect(document.querySelector('.rc-tour')).toBeTruthy();
      
      // Press ESC key
      fireEvent.keyDown(window, { key: 'Escape' });
      
      expect(onClose).toHaveBeenCalledWith(0);
      expect(document.querySelector('.rc-tour')).toBeFalsy();
    });
  });

  describe('keyboard navigation', () => {
    it('should navigate steps with arrow keys', () => {
      const onChange = jest.fn();
      render(
        <Tour
          open
          defaultCurrent={1}
          onChange={onChange}
          steps={[
            {
              title: 'step 1',
              description: '第一步',
            },
            {
              title: 'step 2',
              description: '第二步',
            },
            {
              title: 'step 3',
              description: '第三步',
            },
          ]}
        />,
      );

      expect(document.querySelector('.rc-tour-title').innerHTML).toBe('step 2');

      // Press ArrowLeft to go to previous step
      fireEvent.keyDown(window, { key: 'ArrowLeft' });
      expect(onChange).toHaveBeenCalledWith(0);
      expect(document.querySelector('.rc-tour-title').innerHTML).toBe('step 1');

      // Press ArrowRight to go to next step
      fireEvent.keyDown(window, { key: 'ArrowRight' });
      expect(onChange).toHaveBeenCalledWith(1);
      expect(document.querySelector('.rc-tour-title').innerHTML).toBe('step 2');

      // Press ArrowRight again
      fireEvent.keyDown(window, { key: 'ArrowRight' });
      expect(onChange).toHaveBeenCalledWith(2);
      expect(document.querySelector('.rc-tour-title').innerHTML).toBe('step 3');
    });

    it('should not navigate beyond boundaries', () => {
      const onChange = jest.fn();
      render(
        <Tour
          open
          defaultCurrent={0}
          onChange={onChange}
          steps={[
            {
              title: 'step 1',
              description: '第一步',
            },
            {
              title: 'step 2',
              description: '第二步',
            },
          ]}
        />,
      );

      expect(document.querySelector('.rc-tour-title').innerHTML).toBe('step 1');

      // Press ArrowLeft at first step - should not change
      fireEvent.keyDown(window, { key: 'ArrowLeft' });
      expect(onChange).not.toHaveBeenCalled();
      expect(document.querySelector('.rc-tour-title').innerHTML).toBe('step 1');

      // Navigate to last step
      fireEvent.keyDown(window, { key: 'ArrowRight' });
      expect(onChange).toHaveBeenCalledWith(1);
      expect(document.querySelector('.rc-tour-title').innerHTML).toBe('step 2');

      // Press ArrowRight at last step - should not change
      onChange.mockClear();
      fireEvent.keyDown(window, { key: 'ArrowRight' });
      expect(onChange).not.toHaveBeenCalled();
      expect(document.querySelector('.rc-tour-title').innerHTML).toBe('step 2');
    });

    it('should not navigate when keyboard is disabled', () => {
      const onChange = jest.fn();
      render(
        <Tour
          open
          keyboard={false}
          defaultCurrent={1}
          onChange={onChange}
          steps={[
            {
              title: 'step 1',
              description: '第一步',
            },
            {
              title: 'step 2',
              description: '第二步',
            },
            {
              title: 'step 3',
              description: '第三步',
            },
          ]}
        />,
      );

      expect(document.querySelector('.rc-tour-title').innerHTML).toBe('step 2');

      // Press arrow keys - should not navigate
      fireEvent.keyDown(window, { key: 'ArrowLeft' });
      expect(onChange).not.toHaveBeenCalled();

      fireEvent.keyDown(window, { key: 'ArrowRight' });
      expect(onChange).not.toHaveBeenCalled();

      expect(document.querySelector('.rc-tour-title').innerHTML).toBe('step 2');
    });

    it('should not navigate when keydown in editable elements', () => {
      const onChange = jest.fn();
      const Demo = () => {
        return (
          <div>
            <input id="test-input" type="text" />
            <textarea id="test-textarea" />
            <Tour
              open
              defaultCurrent={1}
              onChange={onChange}
              steps={[
                {
                  title: 'step 1',
                  description: '第一步',
                },
                {
                  title: 'step 2',
                  description: '第二步',
                },
                {
                  title: 'step 3',
                  description: '第三步',
                },
              ]}
            />
          </div>
        );
      };

      render(<Demo />);

      const input = document.getElementById('test-input');
      const textarea = document.getElementById('test-textarea');

      // Focus on input and press arrow keys
      input.focus();
      fireEvent.keyDown(input, { key: 'ArrowLeft' });
      fireEvent.keyDown(input, { key: 'ArrowRight' });
      expect(onChange).not.toHaveBeenCalled();

      // Focus on textarea and press arrow keys
      textarea.focus();
      fireEvent.keyDown(textarea, { key: 'ArrowLeft' });
      fireEvent.keyDown(textarea, { key: 'ArrowRight' });
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('focus management', () => {
    // jsdom has no layout: without this, no element is considered visible, hence focusable
    let offsetParentSpy: { mockRestore: VoidFunction };

    beforeEach(() => {
      offsetParentSpy = spyElementPrototypes(HTMLElement, {
        offsetParent: {
          get() {
            return document.body;
          },
        },
      });
    });

    afterEach(() => {
      offsetParentSpy.mockRestore();
    });

    const FocusDemo = (props: Partial<TourProps>) => {
      const [open, setOpen] = useState(false);
      return (
        <div>
          <button type="button" data-testid="opener" onClick={() => setOpen(true)}>
            open
          </button>
          <button type="button" data-testid="outside">
            outside
          </button>
          <Tour
            open={open}
            onClose={() => setOpen(false)}
            steps={[{ title: 'Step', description: 'Description' }]}
            {...props}
          />
        </div>
      );
    };

    const openTour = () => {
      const opener = screen.getByTestId('opener');
      opener.focus();
      fireEvent.click(opener);
      act(() => {
        jest.runAllTimers();
      });
      return opener;
    };

    it('moves focus into the popup when it opens', () => {
      render(<FocusDemo />);
      openTour();

      const popup = document.querySelector('.rc-tour');
      expect(popup).toBeTruthy();
      expect(popup.contains(document.activeElement)).toBeTruthy();
    });

    it('keeps focus inside the popup while open', () => {
      render(<FocusDemo />);
      openTour();

      // Tab from the last focusable element lands on the page behind the tour
      screen.getByTestId('outside').focus();
      expect(document.querySelector('.rc-tour').contains(document.activeElement)).toBeTruthy();
    });

    it('closes on Escape and gives the focus back to the previous element', () => {
      render(<FocusDemo />);
      const opener = openTour();
      expect(document.activeElement).not.toBe(opener);

      fireEvent.keyDown(window, { key: 'Escape' });
      act(() => {
        jest.runAllTimers();
      });

      expect(document.querySelector('.rc-tour')).toBeFalsy();
      expect(document.activeElement).toBe(opener);

      // The lock is released: the page is reachable again
      screen.getByTestId('outside').focus();
      expect(document.activeElement).toBe(screen.getByTestId('outside'));
    });

    it('does not trap the focus by default without mask', () => {
      render(<FocusDemo mask={false} />);
      const opener = openTour();

      expect(document.activeElement).toBe(opener);
      screen.getByTestId('outside').focus();
      expect(document.activeElement).toBe(screen.getByTestId('outside'));
    });

    it('labels the default panel as a dialog by its title', () => {
      render(<FocusDemo />);
      openTour();

      const dialog = document.querySelector('[role="dialog"]');
      expect(dialog).toBeTruthy();
      expect(document.getElementById(dialog.getAttribute('aria-labelledby'))).toHaveTextContent(
        'Step',
      );
    });

    it('labels the dialog when the title is the number 0', () => {
      render(<FocusDemo steps={[{ title: 0, description: 'Description' }]} />);
      openTour();

      const dialog = document.querySelector('[role="dialog"]');
      expect(document.getElementById(dialog.getAttribute('aria-labelledby'))).toHaveTextContent(
        '0',
      );
    });

    it('keeps the focus in the popup when a step without mask follows a masked one', () => {
      render(
        <FocusDemo
          steps={[
            { title: 'Step 1', description: 'Description' },
            { title: 'Step 2', description: 'Description', mask: false },
          ]}
        />,
      );
      const opener = openTour();
      const popup = document.querySelector('.rc-tour');
      expect(popup.contains(document.activeElement)).toBeTruthy();

      const next = document.querySelector<HTMLElement>('.rc-tour-next-btn');
      next.focus();
      fireEvent.click(next);
      act(() => {
        jest.runAllTimers();
      });

      expect(document.querySelector('.rc-tour')).toBeTruthy();
      expect(document.activeElement).not.toBe(opener);
      expect(document.querySelector('.rc-tour').contains(document.activeElement)).toBeTruthy();
    });

    it('moves the focus into the popup on first open with a delayed getPopupContainer', () => {
      render(<FocusDemo getPopupContainer={(node?: HTMLElement) => node?.parentElement ?? document.body} />);
      openTour();

      const popup = document.querySelector('.rc-tour');
      expect(popup).toBeTruthy();
      expect(popup.contains(document.activeElement)).toBeTruthy();
    });

    it('does not touch the focus when focusTrap is false', () => {
      render(<FocusDemo focusTrap={false} />);
      const opener = openTour();

      expect(document.querySelector('.rc-tour')).toBeTruthy();
      expect(document.activeElement).toBe(opener);

      screen.getByTestId('outside').focus();
      expect(document.activeElement).toBe(screen.getByTestId('outside'));
    });
  });
});
